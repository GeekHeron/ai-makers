import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { rateLimit } from "@/lib/api/rate-limit";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { reviewSchema } from "@/lib/validations/tool";
import { listToolReviews } from "@/lib/data/tools";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const { id } = await context.params;
  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();
  try {
    const reviews = await listToolReviews(supabase, id);
    return apiSuccess({ reviews }, "获取成功");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "查询失败", 500);
  }
}

/** 提交评价：每个用户对每个工具仅一条（数据库 UNIQUE 约束），采用 upsert。 */
export async function POST(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id: toolId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(toolId)) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, "工具 ID 无效", 400);
  }

  const limit = rateLimit(`tool-review:${session.user.id}`, 15, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `评价过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  try {
    const payload = await readJson(request);
    const parsed = reviewSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const supabase = await getSupabaseServerClient();
    if (!supabase) return serviceUnavailableError();

    const { data: tool } = await supabase
      .from("ai_tools")
      .select("id, status")
      .eq("id", toolId)
      .maybeSingle();
    if (!tool || tool.status !== "approved") {
      return apiError("TOOL_NOT_REVIEWABLE", "该工具当前不支持评价", 403);
    }

    const { data, error } = await supabase
      .from("tool_reviews")
      .upsert(
        {
          tool_id: toolId,
          user_id: session.user.id,
          rating: parsed.data.rating,
          content: parsed.data.content,
        },
        { onConflict: "tool_id,user_id" },
      )
      .select("id, tool_id, user_id, rating, content, created_at")
      .single();

    if (error) return apiError("REVIEW_FAILED", error.message, 400);

    await writeAuditLog({
      actorId: session.user.id,
      action: "tool.review",
      targetType: "tool",
      targetId: toolId,
      detail: { rating: parsed.data.rating, reviewId: data.id },
    });

    return apiSuccess({ review: data }, "评价已提交", 201);
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "评价失败", 500);
  }
}
