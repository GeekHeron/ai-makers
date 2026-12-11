import type { PaymentProviderName } from "./types";

function normalizePem(value: string | undefined): string | undefined {
  if (!value) return undefined;
  return value.replace(/\\n/g, "\n").trim();
}

export function getPlatformFeeBps(): number {
  const raw = process.env.PLATFORM_FEE_BPS;
  const parsed = raw ? Number(raw) : 500; // 默认 5%
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 10000) return 500;
  return parsed;
}

export function getPaymentProviderName(): PaymentProviderName {
  const requested = process.env.PAYMENT_PROVIDER?.toLowerCase();
  if (requested === "mock" || requested === "wechat" || requested === "alipay") return requested;
  // 未显式指定时：凭据齐全的真实渠道优先（微信 > 支付宝），否则 Mock，避免线上误以为已收款。
  if (isWeChatConfigured()) return "wechat";
  if (isAlipayConfigured()) return "alipay";
  return "mock";
}

export function isWeChatConfigured(): boolean {
  return Boolean(
    process.env.WECHAT_PAY_APPID &&
      process.env.WECHAT_PAY_MCH_ID &&
      process.env.WECHAT_PAY_API_V3_KEY &&
      process.env.WECHAT_PAY_MERCHANT_CERT_SERIAL &&
      normalizePem(process.env.WECHAT_PAY_PRIVATE_KEY) &&
      normalizePem(process.env.WECHAT_PAY_PLATFORM_CERT)
  );
}

export function isAlipayConfigured(): boolean {
  return Boolean(
    process.env.ALIPAY_APP_ID &&
      normalizePem(process.env.ALIPAY_PRIVATE_KEY) &&
      normalizePem(process.env.ALIPAY_PUBLIC_KEY)
  );
}

export function isPaymentConfigured(): boolean {
  const provider = getPaymentProviderName();
  if (provider === "wechat") return isWeChatConfigured();
  if (provider === "alipay") return isAlipayConfigured();
  return isMockAllowed();
}

export function isMockAllowed(): boolean {
  return process.env.PAYMENT_PROVIDER?.toLowerCase() === "mock" &&
    (process.env.NODE_ENV !== "production" || process.env.PAYMENT_ALLOW_MOCK === "true");
}

export const wechatConfig = {
  get appId() { return process.env.WECHAT_PAY_APPID ?? ""; },
  get mchId() { return process.env.WECHAT_PAY_MCH_ID ?? ""; },
  get apiV3Key() { return process.env.WECHAT_PAY_API_V3_KEY ?? ""; },
  get merchantSerial() { return process.env.WECHAT_PAY_MERCHANT_CERT_SERIAL ?? ""; },
  get privateKey() { return normalizePem(process.env.WECHAT_PAY_PRIVATE_KEY) ?? ""; },
  get platformCert() { return normalizePem(process.env.WECHAT_PAY_PLATFORM_CERT) ?? ""; },
  get notifyUrl() { return process.env.WECHAT_PAY_NOTIFY_URL ?? ""; },
};

export const alipayConfig = {
  get appId() { return process.env.ALIPAY_APP_ID ?? ""; },
  get privateKey() { return normalizePem(process.env.ALIPAY_PRIVATE_KEY) ?? ""; },
  /** 支付宝公钥（用于验签回调与响应），不是应用公钥。 */
  get publicKey() { return normalizePem(process.env.ALIPAY_PUBLIC_KEY) ?? ""; },
  get notifyUrl() { return process.env.ALIPAY_NOTIFY_URL ?? ""; },
  /** 沙箱联调可填 https://openapi-sandbox.dl.alipaydev.com/gateway.do */
  get gateway() { return process.env.ALIPAY_GATEWAY ?? ""; },
  get verifyResponse() { return process.env.ALIPAY_VERIFY_RESPONSE !== "false"; },
};

/** 订单金额 → 平台佣金与卖家应收，均向下取整到分。 */
export function splitAmount(amountCents: number, feeBps = getPlatformFeeBps()) {
  const platformFeeCents = Math.floor((amountCents * feeBps) / 10000);
  return {
    platformFeeCents,
    sellerAmountCents: amountCents - platformFeeCents,
  };
}
