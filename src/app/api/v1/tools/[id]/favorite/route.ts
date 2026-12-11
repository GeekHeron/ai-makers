import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { rateLimit } from "@/lib/api/rate-limit";
import { serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

/** 工具收藏/取消收藏切换。计数由数据库触发器维护。 */
export async function POST(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id: toolId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(toolId)) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, "工具 ID 无效", 400);
  }

  const limit = rateLimit(`tool-fav:${session.user.id}`, 60, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `操作过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  const { data: tool } = await supabase
    .from("ai_tools")
    .select("id, status")
    .eq("id", toolId)
    .maybeSingle();
  if (!tool || tool.status !== "approved") {
    return apiError("TOOL_NOT_FAVORABLE", "该工具当前不支持收藏", 403);
  }

  const { data: existing } = await supabase
    .from("tool_favorites")
    .select("tool_id")
    .eq("tool_id", toolId)
    .eq("user_id", session.user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("tool_favorites")
      .delete()
      .eq("tool_id", toolId)
      .eq("user_id", session.user.id);
    if (error) return apiError("FAVORITE_FAILED", error.message, 400);
  } else {
    const { error } = await supabase
      .from("tool_favorites")
      .insert({ tool_id: toolId, user_id: session.user.id });
    if (error) return apiError("FAVORITE_FAILED", error.message, 400);
  }

  await writeAuditLog({
    actorId: session.user.id,
    action: existing ? "tool.unfavorite" : "tool.favorite",
    targetType: "tool",
    targetId: toolId,
  });

  const { data: updated } = await supabase
    .from("ai_tools")
    .select("favorite_count")
    .eq("id", toolId)
    .single();
  return apiSuccess(
    { favorited: !existing, favoriteCount: updated?.favorite_count ?? 0 },
    existing ? "已取消收藏" : "已收藏",
  );
}
