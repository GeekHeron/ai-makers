import type { NextRequest } from "next/server";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { readJson } from "@/lib/api/guards";
import { requireAdmin } from "@/lib/api/admin-guard";
import { refundRequestSchema } from "@/lib/validations/payment";
import { getPaymentProviderByName, isPaymentConfigured } from "@/lib/payments";
import { createNotification } from "@/lib/data/notifications";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";
const UUID_RE = /^[0-9a-f-]{36}$/i;
type Context = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: Context) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;
  const { admin, session } = guard.ctx;

  if (!isPaymentConfigured()) {
    return apiError("PAYMENT_NOT_CONFIGURED", "支付渠道尚未配置", 503);
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "订单 ID 无效", 400);

  const limit = rateLimit(`refund:${clientIdentifier(request)}`, 10, 60_000);
  if (!limit.allowed) return apiError(ERROR_CODES.RATE_LIMITED, "操作过于频繁", 429);

  try {
    const payload = await readJson(request);
    const parsed = refundRequestSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const { data: order } = await admin.from("payment_orders").select("*").eq("id", id).maybeSingle();
    if (!order) return apiError(ERROR_CODES.NOT_FOUND, "订单不存在", 404);
    if (!["paid", "partially_refunded"].includes(order.status)) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, "该订单当前状态不支持退款", 400);
    }

    const remaining = order.amount_cents - order.refunded_cents;
    const { amountCents, reason } = parsed.data;
    if (amountCents > remaining) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, `最多可退 ¥${(remaining / 100).toFixed(2)}`, 400);
    }

    const refundNo = `RF${Date.now().toString(36).toUpperCase()}${Math.random().toString(16).slice(2, 8).toUpperCase()}`;
    // 按订单记录的渠道退款，避免管理员切换配置后把旧订单退到错误渠道。
    const provider = getPaymentProviderByName(order.provider);
    const refundResult = await provider.refund({
      orderNo: order.order_no,
      refundNo,
      amountCents,
      totalAmountCents: order.amount_cents,
      reason,
    });

    const { error: insertError } = await admin.from("payment_refunds").insert({
      order_id: id,
      refund_no: refundNo,
      provider_refund_no: refundResult.providerRefundNo,
      amount_cents: amountCents,
      reason,
      status: refundResult.status,
    });
    if (insertError) return apiError(ERROR_CODES.INTERNAL_ERROR, "退款记录写入失败", 500);

    if (refundResult.status === "succeeded") {
      const nextRefunded = order.refunded_cents + amountCents;
      await admin.from("payment_orders").update({
        refunded_cents: nextRefunded,
        status: nextRefunded >= order.amount_cents ? "refunded" : "partially_refunded",
      }).eq("id", id);
      await createNotification({
        userId: order.buyer_id,
        type: "payment_refund",
        title: "退款成功",
        content: `订单「${order.title.slice(0, 40)}」已退款 ¥${(amountCents / 100).toFixed(2)}。`,
        link: "/dashboard/orders",
      });
    }

    await writeAuditLog({
      actorId: session.user.id,
      action: "payment.order.refund",
      targetType: "payment_order",
      targetId: id,
      detail: { refundNo, amountCents, reason, providerStatus: refundResult.status },
    });

    return apiSuccess({ refundNo, status: refundResult.status }, "退款已提交");
  } catch (error) {
    console.error("[payment] refund failed", error);
    return apiError(ERROR_CODES.INTERNAL_ERROR, "退款失败，请稍后重试", 500);
  }
}
