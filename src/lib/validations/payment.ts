import { z } from "zod";

const uuid = z.string().uuid("ID 格式不正确");

export const createPaymentOrderSchema = z.object({
  serviceId: uuid,
});

export const invoiceRequestSchema = z.object({
  title: z.string().trim().min(2, "发票抬头至少 2 个字符").max(100, "发票抬头最多 100 个字符"),
  taxNo: z.string().trim().max(30, "税号最多 30 个字符").nullable().optional(),
  email: z.string().trim().email("邮箱格式不正确").max(120),
});

export const refundRequestSchema = z.object({
  amountCents: z.number().int().min(1, "退款金额至少 1 分"),
  reason: z.string().trim().min(2, "请填写退款原因").max(80, "退款原因最多 80 个字符"),
});

export const mockNotifySchema = z.object({
  eventId: z.string().trim().min(1).max(120),
  eventType: z.string().trim().max(120).optional(),
  orderNo: z.string().trim().min(1).max(120),
  paid: z.boolean().optional(),
});

export type CreatePaymentOrderInput = z.infer<typeof createPaymentOrderSchema>;
export type InvoiceRequestInput = z.infer<typeof invoiceRequestSchema>;
export type RefundRequestInput = z.infer<typeof refundRequestSchema>;
