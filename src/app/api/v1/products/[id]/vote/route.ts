import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { rateLimit } from "@/lib/api/rate-limit";
import { serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { createNotification } from "@/lib/data/notifications";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

/** 产品点赞/取消点赞切换。计数由数据库触发器维护。 */
export async function POST(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id: productId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(productId)) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, "产品 ID 无效", 400);
  }

  const limit = rateLimit(`product-vote:${session.user.id}`, 60, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `操作过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  const { data: product } = await supabase
    .from("products")
    .select("id, owner_id, status, name")
    .eq("id", productId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!product || product.status !== "approved") {
    return apiError("PRODUCT_NOT_VOTABLE", "该产品当前不支持点赞", 403);
  }

  const { data: existing } = await supabase
    .from("product_votes")
    .select("product_id")
    .eq("product_id", productId)
    .eq("user_id", session.user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("product_votes")
      .delete()
      .eq("product_id", productId)
      .eq("user_id", session.user.id);
    if (error) return apiError("VOTE_FAILED", error.message, 400);
  } else {
    const { error } = await supabase
      .from("product_votes")
      .insert({ product_id: productId, user_id: session.user.id });
    if (error) return apiError("VOTE_FAILED", error.message, 400);

    if (product.owner_id !== session.user.id) {
      await createNotification({
        userId: product.owner_id,
        type: "vote",
        title: "你的产品收到新的点赞",
        content: product.name.slice(0, 80),
        link: `/products/${productId}`,
      });
    }
  }

  await writeAuditLog({
    actorId: session.user.id,
    action: existing ? "product.unvote" : "product.vote",
    targetType: "product",
    targetId: productId,
  });

  const { data: updated } = await supabase
    .from("products")
    .select("vote_count")
    .eq("id", productId)
    .single();
  return apiSuccess({ voted: !existing, voteCount: updated?.vote_count ?? 0 }, existing ? "已取消点赞" : "已点赞");
}
