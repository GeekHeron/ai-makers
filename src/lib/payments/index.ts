import { getPaymentProviderName } from "./config";
import { alipayProvider } from "./alipay";
import { mockProvider } from "./mock";
import type { PaymentProvider, PaymentProviderName } from "./types";
import { wechatProvider } from "./wechat";

const providers: Record<PaymentProviderName, PaymentProvider> = {
  wechat: wechatProvider,
  alipay: alipayProvider,
  mock: mockProvider,
};

/** 当前配置选择的渠道。 */
export function getPaymentProvider(): PaymentProvider {
  return providers[getPaymentProviderName()];
}

/** 按名字取渠道：退款/回调必须按订单记录的渠道，避免切换配置后串渠道。 */
export function getPaymentProviderByName(name: PaymentProviderName): PaymentProvider {
  return providers[name];
}

/** 渠道对应的异步回调路径。 */
export function getNotifyPath(name: PaymentProviderName): string {
  return name === "mock" ? "/api/v1/payments/notify/mock" : `/api/v1/payments/notify/${name}`;
}

export { alipayProvider } from "./alipay";
export { mockProvider } from "./mock";
export { wechatProvider } from "./wechat";
export * from "./config";
export * from "./types";
