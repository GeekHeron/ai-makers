import {
  createDecipheriv,
  createPublicKey,
  createSign,
  createVerify,
  randomBytes,
} from "node:crypto";
import { wechatConfig } from "./config";
import type {
  CreatePaymentInput,
  CreatePaymentResult,
  PaymentNotifyResult,
  PaymentProvider,
  PaymentStatusResult,
  RefundPaymentInput,
  RefundPaymentResult,
} from "./types";

const API_BASE = "https://api.mch.weixin.qq.com";

function requestPath(url: string): string {
  const parsed = new URL(url);
  return `${parsed.pathname}${parsed.search}`;
}

function authorization(method: string, url: string, body: string): string {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = randomBytes(16).toString("hex");
  const message = `${method}\n${requestPath(url)}\n${timestamp}\n${nonce}\n${body}\n`;
  const signature = createSign("RSA-SHA256").update(message).sign(wechatConfig.privateKey).toString("base64");
  return `WECHATPAY2-SHA256-RSA2048 mchid="${wechatConfig.mchId}",nonce_str="${nonce}",signature="${signature}",timestamp="${timestamp}",serial_no="${wechatConfig.merchantSerial}"`;
}

async function signedRequest<T>(method: "GET" | "POST", url: string, body = ""): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: {
      Accept: "application/json",
      Authorization: authorization(method, url, body),
      ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
    },
    body: method === "POST" ? body : undefined,
    cache: "no-store",
  });
  const text = await response.text();
  if (!response.ok) {
    console.error("[wechat-pay] request failed", response.status, text.slice(0, 300));
    throw new Error("支付渠道请求失败");
  }
  return (text ? JSON.parse(text) : {}) as T;
}

function verifyNotifySignature(headers: Record<string, string>, rawBody: string): void {
  const timestamp = headers["wechatpay-timestamp"];
  const nonce = headers["wechatpay-nonce"];
  const signature = headers["wechatpay-signature"];
  if (!timestamp || !nonce || !signature) throw new Error("回调签名头缺失");

  const message = `${timestamp}\n${nonce}\n${rawBody}\n`;
  const publicKey = createPublicKey(wechatConfig.platformCert);
  const ok = createVerify("RSA-SHA256")
    .update(message)
    .verify(publicKey, Buffer.from(signature, "base64"));
  if (!ok) throw new Error("回调签名验证失败");
}

function decryptResource(resource: Record<string, string>): Record<string, unknown> {
  const key = Buffer.from(wechatConfig.apiV3Key, "utf8");
  if (key.length !== 32) throw new Error("APIv3 密钥长度必须为 32 字节");
  const ciphertext = Buffer.from(resource.ciphertext ?? "", "base64");
  if (ciphertext.length < 16) throw new Error("回调密文无效");
  const authTag = ciphertext.subarray(ciphertext.length - 16);
  const encrypted = ciphertext.subarray(0, ciphertext.length - 16);
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(resource.nonce ?? "", "utf8"));
  decipher.setAuthTag(authTag);
  decipher.setAAD(Buffer.from(resource.associated_data ?? "", "utf8"));
  const plain = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
  return JSON.parse(plain) as Record<string, unknown>;
}

function mapTradeState(state: unknown): PaymentStatusResult["status"] {
  if (state === "SUCCESS") return "paid";
  if (state === "CLOSED" || state === "PAYERROR" || state === "REVOKED") return "closed";
  return "pending";
}

export const wechatProvider: PaymentProvider = {
  name: "wechat",

  async createNativeOrder(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const body = JSON.stringify({
      appid: wechatConfig.appId,
      mchid: wechatConfig.mchId,
      description: input.description.slice(0, 120),
      out_trade_no: input.orderNo,
      notify_url: input.notifyUrl,
      amount: { total: input.amountCents, currency: "CNY" },
    });
    const url = `${API_BASE}/v3/pay/transactions/native`;
    const result = await signedRequest<{ code_url?: string }>("POST", url, body);
    if (!result.code_url) throw new Error("支付渠道未返回支付链接");
    return { provider: "wechat", codeUrl: result.code_url };
  },

  async queryOrder(orderNo: string): Promise<PaymentStatusResult> {
    const url = `${API_BASE}/v3/pay/transactions/out-trade-no/${encodeURIComponent(orderNo)}?mchid=${encodeURIComponent(wechatConfig.mchId)}`;
    const result = await signedRequest<{
      trade_state?: string;
      success_time?: string;
      transaction_id?: string;
    }>("GET", url);
    const status = mapTradeState(result.trade_state);
    return {
      status,
      paid: status === "paid",
      paidAt: result.success_time,
      providerTradeNo: result.transaction_id,
    };
  },

  async refund(input: RefundPaymentInput): Promise<RefundPaymentResult> {
    const body = JSON.stringify({
      out_trade_no: input.orderNo,
      out_refund_no: input.refundNo,
      reason: input.reason.slice(0, 80),
      amount: {
        refund: input.amountCents,
        total: input.totalAmountCents,
        currency: "CNY",
      },
    });
    const url = `${API_BASE}/v3/refund/domestic/refunds`;
    const result = await signedRequest<{ status?: string; out_refund_no?: string }>("POST", url, body);
    const status = result.status === "SUCCESS" ? "succeeded" : result.status === "FAILED" || result.status === "CLOSED" ? "failed" : "pending";
    return {
      status,
      providerRefundNo: result.out_refund_no ?? input.refundNo,
    };
  },

  async parseNotify(headers: Record<string, string>, rawBody: string): Promise<PaymentNotifyResult> {
    verifyNotifySignature(headers, rawBody);
    const payload = JSON.parse(rawBody) as {
      id?: string;
      event_type?: string;
      resource?: Record<string, string>;
    };
    if (!payload.id || !payload.event_type || !payload.resource) throw new Error("回调 body 不完整");

    const resource = decryptResource(payload.resource);
    const orderNo = String(resource.out_trade_no ?? "");
    if (!orderNo) throw new Error("回调缺少订单号");

    return {
      eventId: payload.id,
      eventType: payload.event_type,
      orderNo,
      paid: payload.event_type === "TRANSACTION.SUCCESS" && resource.trade_state === "SUCCESS",
      paidAt: typeof resource.success_time === "string" ? resource.success_time : undefined,
      providerTradeNo: typeof resource.transaction_id === "string" ? resource.transaction_id : undefined,
      raw: resource,
    };
  },
};
