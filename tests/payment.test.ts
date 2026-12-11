import { generateKeyPairSync } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getPaymentProviderName,
  getPlatformFeeBps,
  isAlipayConfigured,
  isMockAllowed,
  splitAmount,
} from "@/lib/payments/config";
import {
  buildAlipaySignContent,
  signAlipayParams,
  verifyAlipaySignature,
} from "@/lib/payments/alipay";
import { getNotifyPath, getPaymentProviderByName } from "@/lib/payments";
import { alipayProvider } from "@/lib/payments/alipay";
import { mockProvider } from "@/lib/payments/mock";
import {
  createPaymentOrderSchema,
  invoiceRequestSchema,
  refundRequestSchema,
} from "@/lib/validations/payment";

const envKeys = [
  "PLATFORM_FEE_BPS",
  "PAYMENT_PROVIDER",
  "PAYMENT_ALLOW_MOCK",
  "WECHAT_PAY_APPID",
  "WECHAT_PAY_MCH_ID",
  "WECHAT_PAY_API_V3_KEY",
  "WECHAT_PAY_PRIVATE_KEY",
  "WECHAT_PAY_MERCHANT_CERT_SERIAL",
  "WECHAT_PAY_PLATFORM_CERT",
  "ALIPAY_APP_ID",
  "ALIPAY_PRIVATE_KEY",
  "ALIPAY_PUBLIC_KEY",
  "ALIPAY_NOTIFY_URL",
  "ALIPAY_GATEWAY",
  "ALIPAY_VERIFY_RESPONSE",
] as const;

const savedEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));

afterEach(() => {
  vi.unstubAllEnvs();
  for (const key of envKeys) {
    const value = savedEnv[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("支付费率与渠道配置", () => {
  it("默认费率为 5%，非法配置回落默认", () => {
    delete process.env.PLATFORM_FEE_BPS;
    expect(getPlatformFeeBps()).toBe(500);
    process.env.PLATFORM_FEE_BPS = "20000";
    expect(getPlatformFeeBps()).toBe(500);
    process.env.PLATFORM_FEE_BPS = "300";
    expect(getPlatformFeeBps()).toBe(300);
  });

  it("金额拆分向下取整到分", () => {
    expect(splitAmount(10000, 500)).toEqual({ platformFeeCents: 500, sellerAmountCents: 9500 });
    expect(splitAmount(101, 500)).toEqual({ platformFeeCents: 5, sellerAmountCents: 96 });
    expect(splitAmount(1000, 0)).toEqual({ platformFeeCents: 0, sellerAmountCents: 1000 });
  });

  it("无凭据时回落 Mock，显式指定优先", () => {
    delete process.env.PAYMENT_PROVIDER;
    expect(getPaymentProviderName()).toBe("mock");
    process.env.PAYMENT_PROVIDER = "wechat";
    expect(getPaymentProviderName()).toBe("wechat");
    process.env.PAYMENT_PROVIDER = "alipay";
    expect(getPaymentProviderName()).toBe("alipay");
  });

  it("支付宝凭据齐全可自动选中，缺公钥则回退", () => {
    delete process.env.PAYMENT_PROVIDER;
    delete process.env.ALIPAY_APP_ID;
    delete process.env.ALIPAY_PRIVATE_KEY;
    delete process.env.ALIPAY_PUBLIC_KEY;
    expect(isAlipayConfigured()).toBe(false);

    process.env.ALIPAY_APP_ID = "2021000000000000";
    process.env.ALIPAY_PRIVATE_KEY = "key";
    expect(isAlipayConfigured()).toBe(false);
    process.env.ALIPAY_PUBLIC_KEY = "pub";
    expect(isAlipayConfigured()).toBe(true);
    expect(getPaymentProviderName()).toBe("alipay");
  });

  it("生产环境默认拒绝 Mock 支付", () => {
    process.env.PAYMENT_PROVIDER = "mock";
    vi.stubEnv("NODE_ENV", "production");
    delete process.env.PAYMENT_ALLOW_MOCK;
    expect(isMockAllowed()).toBe(false);
    process.env.PAYMENT_ALLOW_MOCK = "true";
    expect(isMockAllowed()).toBe(true);
  });
});

describe("Mock 支付适配器", () => {
  it("创建订单返回 mock:// 链接", async () => {
    const result = await mockProvider.createNativeOrder({
      orderNo: "GFTEST",
      description: "测试服务",
      amountCents: 1000,
      notifyUrl: "https://example.com/notify",
    });
    expect(result.provider).toBe("mock");
    expect(result.codeUrl).toBe("mock://pay/GFTEST");
  });

  it("解析回调并校验必需字段", async () => {
    const ok = await mockProvider.parseNotify(
      {},
      JSON.stringify({ eventId: "evt1", orderNo: "GFTEST", paid: true }),
    );
    expect(ok.paid).toBe(true);
    expect(ok.eventType).toBe("TRANSACTION.SUCCESS");
    await expect(mockProvider.parseNotify({}, JSON.stringify({ orderNo: "GFTEST" }))).rejects.toThrow();
  });
});

describe("支付宝适配器", () => {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });

  it("签名串排除 sign/sign_type 与空值并按 key 排序", () => {
    const content = buildAlipaySignContent({
      method: "alipay.trade.precreate",
      sign: "abc",
      sign_type: "RSA2",
      app_id: "2021",
      empty: "",
      nil: null,
      biz_content: '{"a":1}',
    });
    expect(content).toBe('app_id=2021&biz_content={"a":1}&method=alipay.trade.precreate');
  });

  it("RSA2 签名可被支付宝公钥验证，篡改后失败", () => {
    const params = { app_id: "2021000000000000", method: "alipay.trade.query", charset: "utf-8" };
    const sign = signAlipayParams(params, privateKey);
    expect(verifyAlipaySignature(params, sign, publicKey)).toBe(true);
    expect(verifyAlipaySignature({ ...params, charset: "GBK" }, sign, publicKey)).toBe(false);
    expect(verifyAlipaySignature(params, "invalid", publicKey)).toBe(false);
  });

  it("回调验签：app_id 不匹配或签名错误时拒绝", async () => {
    process.env.ALIPAY_APP_ID = "2021000000000000";
    process.env.ALIPAY_PRIVATE_KEY = privateKey;
    process.env.ALIPAY_PUBLIC_KEY = publicKey;

    const notify = {
      app_id: "2021000000000000",
      out_trade_no: "GFTEST1",
      trade_no: "20261125001",
      trade_status: "TRADE_SUCCESS",
      gmt_payment: "2026-11-25 10:00:00",
      sign_type: "RSA2",
    };
    const sign = signAlipayParams(notify, privateKey);
    const body = new URLSearchParams({ ...notify, sign }).toString();

    const result = await alipayProvider.parseNotify({}, body);
    expect(result.paid).toBe(true);
    expect(result.orderNo).toBe("GFTEST1");
    expect(result.eventId).toBe("20261125001:TRADE_SUCCESS");
    expect(result.providerTradeNo).toBe("20261125001");

    const wrongApp = new URLSearchParams({ ...notify, app_id: "other", sign }).toString();
    await expect(alipayProvider.parseNotify({}, wrongApp)).rejects.toThrow("app_id 不匹配");

    const tampered = new URLSearchParams({ ...notify, out_trade_no: "GFHACK", sign }).toString();
    await expect(alipayProvider.parseNotify({}, tampered)).rejects.toThrow("签名验证失败");
  });

  it("未支付与关闭状态映射正确", async () => {
    process.env.ALIPAY_APP_ID = "2021000000000000";
    process.env.ALIPAY_PRIVATE_KEY = privateKey;
    process.env.ALIPAY_PUBLIC_KEY = publicKey;

    for (const [status, paid] of [["WAIT_BUYER_PAY", false], ["TRADE_CLOSED", false], ["TRADE_FINISHED", true]] as const) {
      const notify = {
        app_id: "2021000000000000",
        out_trade_no: "GFTEST2",
        trade_no: "T2",
        trade_status: status,
        sign_type: "RSA2",
      };
      const body = new URLSearchParams({ ...notify, sign: signAlipayParams(notify, privateKey) }).toString();
      const result = await alipayProvider.parseNotify({}, body);
      expect(result.paid).toBe(paid);
    }
  });

  it("按渠道名取适配器与回调路径", () => {
    expect(getPaymentProviderByName("alipay").name).toBe("alipay");
    expect(getPaymentProviderByName("wechat").name).toBe("wechat");
    expect(getNotifyPath("alipay")).toBe("/api/v1/payments/notify/alipay");
    expect(getNotifyPath("wechat")).toBe("/api/v1/payments/notify/wechat");
    expect(getNotifyPath("mock")).toBe("/api/v1/payments/notify/mock");
  });
});

describe("支付接口参数校验", () => {
  it("下单仅接受 UUID 服务 ID", () => {
    expect(createPaymentOrderSchema.safeParse({ serviceId: "30000000-0000-4000-8000-000000000001" }).success).toBe(true);
    expect(createPaymentOrderSchema.safeParse({ serviceId: "abc" }).success).toBe(false);
  });

  it("发票申请校验邮箱与抬头", () => {
    expect(invoiceRequestSchema.safeParse({ title: "某某公司", email: "a@b.com" }).success).toBe(true);
    expect(invoiceRequestSchema.safeParse({ title: "x", email: "bad" }).success).toBe(false);
  });

  it("退款金额必须为正整数分", () => {
    expect(refundRequestSchema.safeParse({ amountCents: 100, reason: "服务未提供" }).success).toBe(true);
    expect(refundRequestSchema.safeParse({ amountCents: 0, reason: "服务未提供" }).success).toBe(false);
    expect(refundRequestSchema.safeParse({ amountCents: 10.5, reason: "服务未提供" }).success).toBe(false);
  });
});
