import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { rateLimit } from "@/lib/api/rate-limit";
import { serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

/** 收藏/取消收藏切换，按 user_id 严格隔离。 */
export async function POST(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id: postId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(postId)) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, "帖子 ID 无效", 400);
  }

  const limit = rateLimit(`bookmark:${session.user.id}`, 60, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `操作过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  const { data: post } = await supabase
    .from("posts")
    .select("id")
    .eq("id", postId)
    .eq("status", "approved")
    .is("deleted_at", null)
    .maybeSingle();
  if (!post) return apiError("POST_NOT_BOOKMARKABLE", "该帖子当前不支持收藏", 403);

  const { data: existing } = await supabase
    .from("bookmarks")
    .select("target_id")
    .eq("user_id", session.user.id)
    .eq("target_type", "post")
    .eq("target_id", postId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("bookmarks")
      .delete()
      .eq("user_id", session.user.id)
      .eq("target_type", "post")
      .eq("target_id", postId);
    if (error) return apiError("BOOKMARK_FAILED", error.message, 400);
  } else {
    const { error } = await supabase
      .from("bookmarks")
      .insert({ user_id: session.user.id, target_type: "post", target_id: postId });
    if (error) return apiError("BOOKMARK_FAILED", error.message, 400);
  }

  await writeAuditLog({
    actorId: session.user.id,
    action: existing ? "post.unbookmark" : "post.bookmark",
    targetType: "post",
    targetId: postId,
  });

  const { data: updated } = await supabase
    .from("posts")
    .select("bookmark_count")
    .eq("id", postId)
    .single();
  return apiSuccess(
    { bookmarked: !existing, bookmarkCount: updated?.bookmark_count ?? 0 },
    existing ? "已取消收藏" : "已收藏",
  );
}
