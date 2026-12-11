import type { NextRequest } from "next/server";
import { getCurrentSession, isPrivileged } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { supportsMatchingV2 } from "@/lib/data/matching";
import { matchingDecisionSchema } from "@/lib/validations/market";
import { createNotification } from "@/lib/data/notifications";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; applicationId: string }> };
const UUID_RE = /^[0-9a-f-]{36}$/i;

export async function PATCH(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();
  const { id, applicationId } = await context.params;
  if (!UUID_RE.test(id) || !UUID_RE.test(applicationId)) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, "参数格式无效", 400);
  }
  const limit = rateLimit(`request-decision:${clientIdentifier(request)}`, 30, 60_000);
  if (!limit.allowed) return apiError(ERROR_CODES.RATE_LIMITED, `操作过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();
  if (!(await supportsMatchingV2(supabase))) {
    return apiError("MIGRATION_REQUIRED", "请先执行 0009 迁移以处理申请", 503);
  }

  const { data: requestItem } = await supabase.from("market_requests").select("user_id, title").eq("id", id).maybeSingle();
  if (!requestItem) return apiError(ERROR_CODES.NOT_FOUND, "需求不存在", 404);
  if (requestItem.user_id !== session.user.id && !isPrivileged(session.profile)) {
    return apiError(ERROR_CODES.FORBIDDEN, "只有需求方可以处理申请", 403);
  }

  try {
    const parsed = matchingDecisionSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }
    const { data, error } = await supabase
      .from("market_request_applications")
      .update({ status: parsed.data.status })
      .eq("id", applicationId)
      .eq("request_id", id)
      .select("id, status, applicant_id, updated_at")
      .single();
    if (error) return apiError("UPDATE_FAILED", error.message, 400);

    if (parsed.data.status === "accepted") {
      await supabase.from("market_requests").update({ collaboration_status: "matched" }).eq("id", id);
    }

    await createNotification({
      userId: data.applicant_id,
      type: "application_result",
      title: parsed.data.status === "accepted" ? "你的服务商申请已被接受" : "你的服务商申请未通过",
      content: requestItem.title,
      link: `/market/${id}`,
    });
    await writeAuditLog({
      actorId: session.user.id,
      action: "request_application.decision",
      targetType: "market_request",
      targetId: id,
      detail: { applicationId, status: parsed.data.status },
    });
    return apiSuccess({ application: data }, parsed.data.status === "accepted" ? "已接受申请，联系方式现可对对方可见" : "已拒绝申请");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "操作失败", 500);
  }
}
