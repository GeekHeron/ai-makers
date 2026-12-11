import { createNotification } from "@/lib/data/notifications";
import { writeAuditLog } from "@/lib/data/audit";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import type { PaymentNotifyResult } from "./types";

/**
 * 支付回调落库：先用 (provider,event_id) 唯一约束做幂等，再更新订单并通知双方。
 * 回调失败必须返回非 2xx 让渠道重试；重复事件返回 duplicate=true，不重复通知。
 */
export async function settleNotification(
  provider: "wechat" | "alipay" | "mock",
  result: PaymentNotifyResult,
): Promise<{ ok: boolean; duplicate?: boolean; error?: string }> {
  const admin = getSupabaseAdminClient();
  if (!admin) return { ok: false, error: "服务端密钥未配置" };

  const { error: eventError } = await admin.from("payment_events").insert({
    provider,
    event_id: result.eventId,
    event_type: result.eventType,
    order_no: result.orderNo,
    payload: result.raw,
  });
  if (eventError) {
    if (eventError.code === "23505") return { ok: true, duplicate: true };
    return { ok: false, error: "事件记录失败" };
  }

  const { data: order, error: orderError } = await admin
    .from("payment_orders")
    .select("id, buyer_id, seller_id, title, status, amount_cents")
    .eq("order_no", result.orderNo)
    .maybeSingle();
  if (orderError || !order) return { ok: false, error: "订单不存在" };

  if (order.status !== "pending") return { ok: true, duplicate: true };

  if (!result.paid) {
    const { error } = await admin
      .from("payment_orders")
      .update({ status: "cancelled" })
      .eq("id", order.id)
      .eq("status", "pending");
    if (error) return { ok: false, error: "订单状态更新失败" };
    return { ok: true };
  }

  const { error: updateError } = await admin
    .from("payment_orders")
    .update({
      status: "paid",
      paid_at: result.paidAt ?? new Date().toISOString(),
      provider_trade_no: result.providerTradeNo ?? null,
    })
    .eq("id", order.id)
    .eq("status", "pending");
  if (updateError) return { ok: false, error: "订单状态更新失败" };

  await createNotification({
    userId: order.buyer_id,
    type: "payment",
    title: "支付成功",
    content: `订单「${order.title.slice(0, 40)}」已支付 ¥${(order.amount_cents / 100).toFixed(2)}。`,
    link: "/dashboard/orders",
  });
  await createNotification({
    userId: order.seller_id,
    type: "payment",
    title: "收到新订单",
    content: `你的服务「${order.title.slice(0, 40)}」产生一笔新订单，请在个人中心查看。`,
    link: "/dashboard/orders",
  });
  await writeAuditLog({
    actorId: order.buyer_id,
    action: "payment.order.paid",
    targetType: "payment_order",
    targetId: order.id,
    detail: { orderNo: result.orderNo, provider, amountCents: order.amount_cents },
  });

  return { ok: true };
}
