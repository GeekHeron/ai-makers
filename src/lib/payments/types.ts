/** 支付渠道统一接口：真实渠道（微信支付 V3 / 支付宝开放平台）与本地 Mock 都实现它。 */
export type PaymentProviderName = "wechat" | "alipay" | "mock";

export interface CreatePaymentInput {
  orderNo: string;
  description: string;
  amountCents: number;
  notifyUrl: string;
}

export interface CreatePaymentResult {
  provider: PaymentProviderName;
  /** 微信 code_url / 支付宝 qr_code 支付链接；Mock 为 mock:// 链接。 */
  codeUrl: string;
  /** 供前端直接渲染的 data URL，可为空。 */
  qrDataUrl?: string;
  providerTradeNo?: string;
}

export interface PaymentStatusResult {
  paid: boolean;
  status: "pending" | "paid" | "closed" | "failed";
  paidAt?: string;
  providerTradeNo?: string;
}

export interface RefundPaymentInput {
  orderNo: string;
  refundNo: string;
  amountCents: number;
  totalAmountCents: number;
  reason: string;
}

export interface RefundPaymentResult {
  providerRefundNo: string;
  status: "pending" | "succeeded" | "failed";
}

export interface PaymentNotifyResult {
  eventId: string;
  eventType: string;
  orderNo: string;
  paid: boolean;
  paidAt?: string;
  providerTradeNo?: string;
  raw: Record<string, unknown>;
}

export interface PaymentProvider {
  readonly name: PaymentProviderName;
  createNativeOrder(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  queryOrder(orderNo: string): Promise<PaymentStatusResult>;
  refund(input: RefundPaymentInput): Promise<RefundPaymentResult>;
  /** 解析并验证回调；非 HTTP 渠道（Mock）可直接接收业务数据。 */
  parseNotify(headers: Record<string, string>, rawBody: string): Promise<PaymentNotifyResult>;
}
