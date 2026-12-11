import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { createNotification } from "@/lib/data/notifications";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function unauthenticated() {
  if (!isSupabaseConfigured()) return apiError("SERVICE_NOT_CONFIGURED", "尚未配置 Supabase 环境变量", 503);
  return apiError(ERROR_CODES.UNAUTHORIZED, "请先登录后再关注用户", 401);
}

async function handle(request: NextRequest, id: string, follow: boolean) {
  const session = await getCurrentSession();
  if (!session) return unauthenticated();

  if (!/^[0-9a-f-]{36}$/i.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "用户 ID 格式不正确", 400);
  if (session.user.id === id) return apiError(ERROR_CODES.VALIDATION_ERROR, "不能关注自己", 400);

  const limit = rateLimit(`follow:${clientIdentifier(request)}`, 60, 60_000);
  if (!limit.allowed) return apiError(ERROR_CODES.RATE_LIMITED, `操作过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);

  const supabase = await getSupabaseServerClient();
  if (!supabase) return unauthenticated();

  const { data: target } = await supabase.from("profiles").select("id").eq("id", id).maybeSingle();
  if (!target) return apiError(ERROR_CODES.NOT_FOUND, "目标用户不存在", 404);

  const { data: existing } = await supabase
    .from("user_follows")
    .select("follower_id")
    .eq("follower_id", session.user.id)
    .eq("following_id", id)
    .maybeSingle();

  const result = follow
    ? await supabase.from("user_follows").upsert({ follower_id: session.user.id, following_id: id }, { onConflict: "follower_id,following_id", ignoreDuplicates: true })
    : await supabase.from("user_follows").delete().eq("follower_id", session.user.id).eq("following_id", id);

  if (result.error) return apiError("FOLLOW_FAILED", result.error.message, 400);

  if (follow && !existing && id !== session.user.id) {
    await createNotification({
      userId: id,
      type: "follow",
      title: "有一位新创客关注了你",
      content: session.profile?.display_name ?? "创客",
      link: `/u/${session.profile?.username ?? ""}`,
    });
  }

  const { count } = await supabase.from("user_follows").select("follower_id", { count: "exact", head: true }).eq("following_id", id);
  return apiSuccess({ following: follow, followers: count ?? 0 }, follow ? "关注成功" : "已取消关注");
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(request, id, true);
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handle(request, id, false);
}
