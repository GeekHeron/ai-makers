import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { invoiceRequestSchema } from "@/lib/validations/payment";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";
const UUID_RE = /^[0-9a-f-]{36}$/i;
type Context = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "订单 ID 无效", 400);

  const limit = rateLimit(`invoice:${clientIdentifier(request)}`, 10, 60_000);
  if (!limit.allowed) return apiError(ERROR_CODES.RATE_LIMITED, "提交过于频繁", 429);

  try {
    const payload = await readJson(request);
    const parsed = invoiceRequestSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const admin = getSupabaseAdminClient();
    if (!admin) return apiError("SERVICE_NOT_CONFIGURED", "服务端密钥未配置", 503);

    const { data: order } = await admin
      .from("payment_orders")
      .select("id, buyer_id, amount_cents, status")
      .eq("id", id)
      .maybeSingle();
    if (!order) return apiError(ERROR_CODES.NOT_FOUND, "订单不存在", 404);
    if (order.buyer_id !== session.user.id) return apiError(ERROR_CODES.FORBIDDEN, "只能为自己的订单申请发票", 403);
    if (!["paid", "partially_refunded", "refunded"].includes(order.status)) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, "订单未支付，暂不能申请发票", 400);
    }

    const input = parsed.data;
    const { error } = await admin.from("payment_invoices").upsert({
      order_id: id,
      title: input.title,
      tax_no: input.taxNo ?? null,
      email: input.email,
      amount_cents: order.amount_cents,
      status: "requested",
    }, { onConflict: "order_id" });
    if (error) return apiError(ERROR_CODES.INTERNAL_ERROR, "发票申请提交失败", 500);

    await admin.from("payment_orders").update({
      invoice_title: input.title,
      invoice_tax_no: input.taxNo ?? null,
      invoice_email: input.email,
    }).eq("id", id);

    await writeAuditLog({
      actorId: session.user.id,
      action: "payment.invoice.request",
      targetType: "payment_order",
      targetId: id,
      detail: { title: input.title },
    });
    return apiSuccess({ id }, "发票申请已提交", 201);
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "提交失败", 500);
  }
}
