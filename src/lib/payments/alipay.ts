import { createSign, createVerify } from "node:crypto";
import { alipayConfig } from "./config";
import type {
  CreatePaymentInput,
  CreatePaymentResult,
  PaymentNotifyResult,
  PaymentProvider,
  PaymentStatusResult,
  RefundPaymentInput,
  RefundPaymentResult,
} from "./types";

/** 支付宝开放平台网关（基于 RSA2 签名的 OpenAPI，非 OAuth） */
const DEFAULT_GATEWAY = "https://openapi.alipay.com/gateway.do";

function normalizePem(value: string): string {
  return value.replace(/\\n/g, "\n").trim();
}

/** 支付宝金额单位为「元」，字符串保留两位小数；内部统一用「分」。 */
function toYuan(cents: number): string {
  return (cents / 100).toFixed(2);
}

/** 支付宝时间戳格式：yyyy-MM-dd HH:mm:ss，时区 GMT+8。 */
function gatewayTimestamp(): string {
  return new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().replace("T", " ").slice(0, 19);
}

/**
 * 拼接待签名串：排除 sign / sign_type 与空值，按参数名 ASCII 升序。
 * 参考支付宝 AlipaySignature.getSignContent 行为。
 */
export function buildAlipaySignContent(params: Record<string, unknown>): string {
  return Object.keys(params)
    .filter((key) => key !== "sign" && key !== "sign_type")
    .filter((key) => {
      const value = params[key];
      return value !== undefined && value !== null && value !== "";
    })
    .sort()
    .map((key) => {
      const value = params[key];
      return `${key}=${typeof value === "object" ? JSON.stringify(value) : String(value)}`;
    })
    .join("&");
}

/** 用应用私钥生成 RSA2（SHA256withRSA）签名，返回 base64。 */
export function signAlipayParams(params: Record<string, unknown>, privateKeyPem: string): string {
  const content = buildAlipaySignContent(params);
  const sign = createSign("RSA-SHA256").update(content, "utf8").sign(normalizePem(privateKeyPem));
  return sign.toString("base64");
}

/** 用支付宝公钥验签。signType 仅支持 RSA2。 */
export function verifyAlipaySignature(
  params: Record<string, unknown>,
  signature: string,
  publicKeyPem: string,
): boolean {
  if (!signature) return false;
  const content = buildAlipaySignContent(params);
  try {
    return createVerify("RSA-SHA256")
      .update(content, "utf8")
      .verify(normalizePem(publicKeyPem), Buffer.from(signature, "base64"));
  } catch {
    return false;
  }
}

function gatewayUrl(): string {
  return alipayConfig.gateway || DEFAULT_GATEWAY;
}

/**
 * 调用支付宝网关：公共参数 + biz_content 一起参与签名，POST form-urlencoded。
 * 返回去掉 sign 后的响应对象，并校验业务 code。
 */
async function gatewayRequest<T>(method: string, bizContent: Record<string, unknown>): Promise<T> {
  const common: Record<string, string> = {
    app_id: alipayConfig.appId,
    method,
    format: "JSON",
    charset: "utf-8",
    sign_type: "RSA2",
    timestamp: gatewayTimestamp(),
    version: "1.0",
    biz_content: JSON.stringify(bizContent),
  };
  const sign = signAlipayParams(common, alipayConfig.privateKey);
  const form = new URLSearchParams({ ...common, sign });

  const response = await fetch(gatewayUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
    body: form.toString(),
    cache: "no-store",
  });
  const text = await response.text();
  if (!response.ok) {
    console.error("[alipay] gateway http error", response.status, text.slice(0, 300));
    throw new Error("支付渠道请求失败");
  }

  const envelope = JSON.parse(text) as Record<string, unknown>;
  const responseKey = `${method.replace(/\./g, "_")}_response`;
  const payload = envelope[responseKey] as Record<string, unknown> | undefined;
  if (!payload) {
    console.error("[alipay] unexpected response", text.slice(0, 300));
    throw new Error("支付渠道响应格式异常");
  }

  // 响应验签：默认开启；联调阶段可用 ALIPAY_VERIFY_RESPONSE=false 临时关闭。
  if (alipayConfig.verifyResponse) {
    const signature = typeof envelope.sign === "string" ? envelope.sign : "";
    const signedPayload = Object.fromEntries(
      Object.entries(payload).filter(([, value]) => typeof value === "string" || typeof value === "number"),
    );
    if (!verifyAlipaySignature(signedPayload, signature, alipayConfig.publicKey)) {
      throw new Error("支付渠道响应验签失败");
    }
  }

  if (payload.code !== "10000") {
    console.error("[alipay] business error", payload.code, payload.msg, payload.sub_msg);
    throw new Error(typeof payload.sub_msg === "string" ? payload.sub_msg : "支付渠道业务处理失败");
  }
  return payload as T;
}

function mapTradeStatus(status: unknown): PaymentStatusResult["status"] {
  if (status === "TRADE_SUCCESS" || status === "TRADE_FINISHED") return "paid";
  if (status === "TRADE_CLOSED") return "closed";
  return "pending";
}

export const alipayProvider: PaymentProvider = {
  name: "alipay",

  /** 当面付「扫码支付」：alipay.trade.precreate 返回 qr_code，前端渲染为二维码。 */
  async createNativeOrder(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const result = await gatewayRequest<{ qr_code?: string; out_trade_no?: string }>(
      "alipay.trade.precreate",
      {
        out_trade_no: input.orderNo,
        total_amount: toYuan(input.amountCents),
        subject: input.description.slice(0, 256),
        // 二维码 30 分钟有效，与订单轮询节奏匹配。
        qr_code_timeout_express: "30m",
      },
    );
    if (!result.qr_code) throw new Error("支付渠道未返回支付链接");
    return { provider: "alipay", codeUrl: result.qr_code };
  },

  async queryOrder(orderNo: string): Promise<PaymentStatusResult> {
    const result = await gatewayRequest<{
      trade_status?: string;
      send_pay_date?: string;
      trade_no?: string;
    }>("alipay.trade.query", { out_trade_no: orderNo });
    const status = mapTradeStatus(result.trade_status);
    return {
      status,
      paid: status === "paid",
      paidAt: result.send_pay_date,
      providerTradeNo: result.trade_no,
    };
  },

  async refund(input: RefundPaymentInput): Promise<RefundPaymentResult> {
    const result = await gatewayRequest<{
      fund_change?: string;
      trade_no?: string;
      refund_fee?: string;
    }>("alipay.trade.refund", {
      out_trade_no: input.orderNo,
      out_request_no: input.refundNo,
      refund_amount: toYuan(input.amountCents),
      refund_reason: input.reason.slice(0, 256),
    });
    const status = result.fund_change === "Y" ? "succeeded" : "pending";
    return {
      status,
      providerRefundNo: result.trade_no ?? input.refundNo,
    };
  },

  /** 异步通知：form-urlencoded → 用支付宝公钥验签 → 映射为统一事件。 */
  async parseNotify(headers: Record<string, string>, rawBody: string): Promise<PaymentNotifyResult> {
    const params = Object.fromEntries(new URLSearchParams(rawBody).entries());
    const signature = params.sign ?? "";

    const appId = params.app_id;
    if (appId !== alipayConfig.appId) throw new Error("回调 app_id 不匹配");
    if (!verifyAlipaySignature(params, signature, alipayConfig.publicKey)) {
      throw new Error("回调签名验证失败");
    }

    const orderNo = String(params.out_trade_no ?? "");
    if (!orderNo) throw new Error("回调缺少订单号");

    const tradeStatus = String(params.trade_status ?? "");
    const status = mapTradeStatus(tradeStatus);
    // 支付宝没有 event_id：用 交易号+状态 构造稳定幂等键，重复通知会被唯一约束去重。
    const eventId = `${params.trade_no ?? orderNo}:${tradeStatus}`;

    return {
      eventId,
      eventType: `TRADE.${tradeStatus}`,
      orderNo,
      paid: status === "paid",
      paidAt: typeof params.gmt_payment === "string" ? params.gmt_payment : undefined,
      providerTradeNo: typeof params.trade_no === "string" ? params.trade_no : undefined,
      raw: params,
    };
  },
};
