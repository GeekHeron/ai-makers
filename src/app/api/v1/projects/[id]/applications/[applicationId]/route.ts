import type { NextRequest } from "next/server";
import { getCurrentSession, isPrivileged } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { applicationDecisionSchema } from "@/lib/validations/project";
import { createNotification } from "@/lib/data/notifications";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string; applicationId: string }> };
const UUID_RE = /^[0-9a-f-]{36}$/i;

/** 项目负责人接受或拒绝合作申请（RLS 限制仅 owner 可 UPDATE）。 */
export async function PATCH(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id: projectId, applicationId } = await context.params;
  if (!UUID_RE.test(projectId) || !UUID_RE.test(applicationId)) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, "参数 ID 无效", 400);
  }

  const limit = rateLimit(`application-decision:${clientIdentifier(request)}`, 30, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `操作过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  try {
    const payload = await readJson(request);
    const parsed = applicationDecisionSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const supabase = await getSupabaseServerClient();
    if (!supabase) return serviceUnavailableError();

    const { data: project } = await supabase
      .from("projects")
      .select("id, owner_id, title")
      .eq("id", projectId)
      .is("deleted_at", null)
      .maybeSingle();
    if (!project) return apiError(ERROR_CODES.NOT_FOUND, "项目不存在", 404);
    if (project.owner_id !== session.user.id && !isPrivileged(session.profile)) {
      return apiError(ERROR_CODES.FORBIDDEN, "只有项目负责人可以处理申请", 403);
    }

    const { data: application } = await supabase
      .from("project_applications")
      .select("id, applicant_id, status")
      .eq("id", applicationId)
      .eq("project_id", projectId)
      .maybeSingle();
    if (!application) return apiError(ERROR_CODES.NOT_FOUND, "申请不存在", 404);

    const { data: updated, error } = await supabase
      .from("project_applications")
      .update({ status: parsed.data.status })
      .eq("id", applicationId)
      .select("id, status, updated_at")
      .single();
    if (error) return apiError("DECISION_FAILED", error.message, 400);

    if (application.applicant_id !== session.user.id) {
      await createNotification({
        userId: application.applicant_id,
        type: "application_result",
        title: parsed.data.status === "accepted" ? "合作申请已通过" : "合作申请未通过",
        content: `你申请参与的「${project.title}」已有处理结果`,
        link: `/projects/${projectId}`,
      });
    }

    await writeAuditLog({
      actorId: session.user.id,
      action: "application.decision",
      targetType: "project_application",
      targetId: applicationId,
      detail: { status: parsed.data.status, projectId },
    });

    return apiSuccess({ application: updated }, parsed.data.status === "accepted" ? "已接受申请" : "已拒绝申请");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "处理失败", 500);
  }
}
