import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { supportsProductV2 } from "@/lib/data/products";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, "产品 ID 无效", 400);
  }

  const limit = rateLimit(`product-favorite:${clientIdentifier(request)}`, 60, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `操作过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();
  if (!(await supportsProductV2(supabase))) {
    return apiError("MIGRATION_REQUIRED", "请先执行 0008 迁移以启用产品收藏", 503);
  }

  const { data: product, error: productError } = await supabase
    .from("products")
    .select("id, status, deleted_at")
    .eq("id", id)
    .maybeSingle();
  if (productError) return apiError(ERROR_CODES.INTERNAL_ERROR, productError.message, 500);
  if (!product || product.status !== "approved" || product.deleted_at) {
    return apiError(ERROR_CODES.FORBIDDEN, "该产品暂不可收藏", 403);
  }

  const { data: existing } = await supabase
    .from("product_favorites")
    .select("product_id")
    .eq("product_id", id)
    .eq("user_id", session.user.id)
    .maybeSingle();

  const favorited = !existing;
  const { error } = favorited
    ? await supabase.from("product_favorites").insert({ product_id: id, user_id: session.user.id })
    : await supabase.from("product_favorites").delete().eq("product_id", id).eq("user_id", session.user.id);
  if (error) return apiError(ERROR_CODES.INTERNAL_ERROR, error.message, 500);

  const { data: updated } = await supabase.from("products").select("favorite_count").eq("id", id).single();

  await writeAuditLog({
    actorId: session.user.id,
    action: favorited ? "product.favorite" : "product.unfavorite",
    targetType: "product",
    targetId: id,
  });

  return apiSuccess({ favorited, favoriteCount: updated?.favorite_count ?? 0 }, favorited ? "已收藏" : "已取消收藏");
}
