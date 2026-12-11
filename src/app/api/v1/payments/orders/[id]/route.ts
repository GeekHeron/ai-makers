import type { NextRequest } from "next/server";
import { getCurrentSession, isPrivileged } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";
const UUID_RE = /^[0-9a-f-]{36}$/i;
type Context = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "订单 ID 无效", 400);

  const admin = getSupabaseAdminClient();
  if (!admin) return apiError("SERVICE_NOT_CONFIGURED", "服务端密钥未配置", 503);

  const { data: order, error } = await admin.from("payment_orders").select("*").eq("id", id).maybeSingle();
  if (error) return apiError(ERROR_CODES.INTERNAL_ERROR, "订单查询失败", 500);
  if (!order) return apiError(ERROR_CODES.NOT_FOUND, "订单不存在", 404);
  if (order.buyer_id !== session.user.id && order.seller_id !== session.user.id && !isPrivileged(session.profile)) {
    return apiError(ERROR_CODES.FORBIDDEN, "无权查看该订单", 403);
  }

  const { data: refunds } = await admin
    .from("payment_refunds")
    .select("*")
    .eq("order_id", id)
    .order("created_at", { ascending: false });

  return apiSuccess({ order, refunds: refunds ?? [] }, "获取成功");
}

/** 买家取消未支付订单。 */
export async function DELETE(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "订单 ID 无效", 400);

  const limit = rateLimit(`order-cancel:${clientIdentifier(request)}`, 20, 60_000);
  if (!limit.allowed) return apiError(ERROR_CODES.RATE_LIMITED, "操作过于频繁", 429);

  const admin = getSupabaseAdminClient();
  if (!admin) return apiError("SERVICE_NOT_CONFIGURED", "服务端密钥未配置", 503);

  const { data: order } = await admin
    .from("payment_orders")
    .select("id, buyer_id, status")
    .eq("id", id)
    .maybeSingle();
  if (!order) return apiError(ERROR_CODES.NOT_FOUND, "订单不存在", 404);
  if (order.buyer_id !== session.user.id) return apiError(ERROR_CODES.FORBIDDEN, "只能取消自己的订单", 403);
  if (order.status !== "pending") return apiError(ERROR_CODES.VALIDATION_ERROR, "该订单已无法取消", 400);

  const { error } = await admin
    .from("payment_orders")
    .update({ status: "cancelled" })
    .eq("id", id)
    .eq("status", "pending");
  if (error) return apiError(ERROR_CODES.INTERNAL_ERROR, "取消失败", 500);

  await writeAuditLog({
    actorId: session.user.id,
    action: "payment.order.cancel",
    targetType: "payment_order",
    targetId: id,
  });
  return apiSuccess({ id }, "订单已取消");
}
