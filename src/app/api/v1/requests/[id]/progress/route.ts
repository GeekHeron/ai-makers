import type { NextRequest } from "next/server";
import { getCurrentSession, isPrivileged } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { supportsMatchingV2 } from "@/lib/data/matching";
import { matchingProgressSchema } from "@/lib/validations/market";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "需求 ID 无效", 400);

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();
  if (!(await supportsMatchingV2(supabase))) {
    return apiError("MIGRATION_REQUIRED", "请先执行 0009 迁移以更新合作进度", 503);
  }

  const { data: existing } = await supabase.from("market_requests").select("user_id").eq("id", id).maybeSingle();
  if (!existing) return apiError(ERROR_CODES.NOT_FOUND, "需求不存在", 404);
  if (existing.user_id !== session.user.id && !isPrivileged(session.profile)) {
    return apiError(ERROR_CODES.FORBIDDEN, "只有需求方可以更新合作进度", 403);
  }

  try {
    const parsed = matchingProgressSchema.safeParse(await readJson(request));
    const fields = parsed.success ? parsed.data : null;
    if (!fields || Object.keys(fields).length === 0) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, "没有需要更新的字段", 400);
    }
    const { error } = await supabase.from("market_requests").update(fields).eq("id", id);
    if (error) return apiError("UPDATE_FAILED", error.message, 400);
    await writeAuditLog({
      actorId: session.user.id,
      action: "request.progress",
      targetType: "market_request",
      targetId: id,
      detail: fields,
    });
    return apiSuccess({ fields }, "合作进度已更新");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "更新失败", 500);
  }
}
