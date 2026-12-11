import type {
  CreatePaymentInput,
  CreatePaymentResult,
  PaymentNotifyResult,
  PaymentProvider,
  PaymentStatusResult,
  RefundPaymentInput,
  RefundPaymentResult,
} from "./types";

/** 仅用于本地/测试联调：不产生真实资金流，生产需显式开启 PAYMENT_ALLOW_MOCK。 */
export const mockProvider: PaymentProvider = {
  name: "mock",

  async createNativeOrder(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    return {
      provider: "mock",
      codeUrl: `mock://pay/${input.orderNo}`,
      providerTradeNo: `mock_${input.orderNo}`,
    };
  },

  async queryOrder(): Promise<PaymentStatusResult> {
    return { status: "pending", paid: false };
  },

  async refund(input: RefundPaymentInput): Promise<RefundPaymentResult> {
    return { providerRefundNo: `mock_refund_${input.refundNo}`, status: "succeeded" };
  },

  async parseNotify(_headers: Record<string, string>, rawBody: string): Promise<PaymentNotifyResult> {
    const parsed = JSON.parse(rawBody) as Partial<PaymentNotifyResult>;
    if (!parsed.eventId || !parsed.orderNo) throw new Error("Mock 回调数据不完整");
    return {
      eventId: parsed.eventId,
      eventType: parsed.eventType ?? "TRANSACTION.SUCCESS",
      orderNo: parsed.orderNo,
      paid: parsed.paid ?? true,
      paidAt: parsed.paidAt,
      raw: parsed.raw ?? {},
    };
  },
};
