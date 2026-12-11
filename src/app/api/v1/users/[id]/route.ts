import type { NextRequest } from "next/server";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const PUBLIC_FIELDS = "id, username, display_name, avatar_url, bio, is_verified, created_at";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "用户 ID 格式不正确", 400);

  const supabase = await getSupabaseServerClient();
  if (!supabase) return apiError("SERVICE_NOT_CONFIGURED", "尚未配置 Supabase 环境变量", 503);

  const { data: profile, error } = await supabase.from("profiles").select(PUBLIC_FIELDS).eq("id", id).maybeSingle();
  if (error) return apiError("QUERY_FAILED", error.message, 400);
  if (!profile) return apiError(ERROR_CODES.NOT_FOUND, "用户不存在", 404);

  const [{ count: posts }, { count: followers }, { count: following }] = await Promise.all([
    supabase.from("posts").select("id", { count: "exact", head: true }).eq("author_id", id).eq("status", "approved").is("deleted_at", null),
    supabase.from("user_follows").select("follower_id", { count: "exact", head: true }).eq("following_id", id),
    supabase.from("user_follows").select("following_id", { count: "exact", head: true }).eq("follower_id", id),
  ]);

  return apiSuccess({ profile, stats: { posts: posts ?? 0, followers: followers ?? 0, following: following ?? 0 } }, "获取成功");
}
