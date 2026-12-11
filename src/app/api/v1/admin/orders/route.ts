import type { NextRequest } from "next/server";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { requireAdmin } from "@/lib/api/admin-guard";

export const dynamic = "force-dynamic";
const STATUSES = ["pending", "paid", "failed", "cancelled", "refunded", "partially_refunded"];

export async function GET(request: NextRequest) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;
  const { admin } = guard.ctx;

  const params = request.nextUrl.searchParams;
  const status = params.get("status");
  const q = params.get("q")?.trim().replace(/[,()\\]/g, " ") ?? "";
  const page = Math.max(1, Math.min(10000, Number(params.get("page") ?? 1) || 1));
  const pageSize = Math.max(1, Math.min(50, Number(params.get("pageSize") ?? 20) || 20));
  const from = (page - 1) * pageSize;

  let query = admin.from("payment_orders").select("*", { count: "exact" });
  if (status && STATUSES.includes(status)) query = query.eq("status", status);
  if (q) query = query.or(`order_no.ilike.%${q}%,title.ilike.%${q}%`);

  const { data, count, error } = await query.order("created_at", { ascending: false }).range(from, from + pageSize - 1);
  if (error) return apiError(ERROR_CODES.INTERNAL_ERROR, "订单查询失败", 500);

  return apiSuccess({
    orders: data ?? [],
    total: count ?? 0,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil((count ?? 0) / pageSize)),
  }, "获取成功");
}
