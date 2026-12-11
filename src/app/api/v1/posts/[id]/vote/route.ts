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

/** 点赞/取消点赞切换。计数由数据库触发器维护，客户端无法直接修改统计字段。 */
export async function POST(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id: postId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(postId)) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, "帖子 ID 无效", 400);
  }

  const limit = rateLimit(`vote:${session.user.id}`, 60, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `操作过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  const { data: post } = await supabase
    .from("posts")
    .select("id, author_id, status, title")
    .eq("id", postId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!post || post.status !== "approved") {
    return apiError("POST_NOT_VOTABLE", "该帖子当前不支持点赞", 403);
  }

  const { data: existing } = await supabase
    .from("post_votes")
    .select("post_id")
    .eq("post_id", postId)
    .eq("user_id", session.user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase.from("post_votes").delete().eq("post_id", postId).eq("user_id", session.user.id);
    if (error) return apiError("VOTE_FAILED", error.message, 400);
  } else {
    const { error } = await supabase.from("post_votes").insert({ post_id: postId, user_id: session.user.id });
    if (error) return apiError("VOTE_FAILED", error.message, 400);

    if (post.author_id !== session.user.id) {
      await createNotification({
        userId: post.author_id,
        type: "vote",
        title: "你的帖子收到新的点赞",
        content: post.title.slice(0, 80),
        link: `/community/${postId}`,
      });
    }
  }

  await writeAuditLog({
    actorId: session.user.id,
    action: existing ? "post.unvote" : "post.vote",
    targetType: "post",
    targetId: postId,
  });

  const { data: updated } = await supabase.from("posts").select("like_count").eq("id", postId).single();
  return apiSuccess({ voted: !existing, likeCount: updated?.like_count ?? 0 }, existing ? "已取消点赞" : "已点赞");
}
