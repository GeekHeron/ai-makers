import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { rateLimit } from "@/lib/api/rate-limit";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { projectApplicationSchema } from "@/lib/validations/project";
import { createNotification } from "@/lib/data/notifications";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

/** 提交合作申请。RLS 保证申请人身份，唯一约束 (project_id, applicant_id) 防重复。 */
export async function POST(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id: projectId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, "项目 ID 无效", 400);
  }

  const limit = rateLimit(`project-apply:${session.user.id}`, 20, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `申请过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  try {
    const payload = await readJson(request);
    const parsed = projectApplicationSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const supabase = await getSupabaseServerClient();
    if (!supabase) return serviceUnavailableError();

    const { data: project } = await supabase
      .from("projects")
      .select("id, owner_id, title, status")
      .eq("id", projectId)
      .is("deleted_at", null)
      .maybeSingle();
    if (!project || project.status !== "approved") {
      return apiError(ERROR_CODES.NOT_FOUND, "项目不存在或暂不可申请", 404);
    }
    if (project.owner_id === session.user.id) {
      return apiError(ERROR_CODES.FORBIDDEN, "不能申请自己发布的项目", 403);
    }

    const { data, error } = await supabase
      .from("project_applications")
      .insert({
        project_id: projectId,
        applicant_id: session.user.id,
        message: parsed.data.message,
      })
      .select("id, status, created_at")
      .single();

    if (error) {
      if (error.code === "23505") return apiError("ALREADY_APPLIED", "你已申请过该项目，请勿重复提交", 409);
      return apiError("APPLY_FAILED", error.message, 400);
    }

    await createNotification({
      userId: project.owner_id,
      type: "application",
      title: "你的项目收到新的合作申请",
      content: `${session.profile?.display_name ?? "一位创客"} 申请参与「${project.title}」`,
      link: `/dashboard/applications`,
    });

    await writeAuditLog({
      actorId: session.user.id,
      action: "project.apply",
      targetType: "project",
      targetId: projectId,
      detail: { applicationId: data.id },
    });

    return apiSuccess({ application: data }, "合作申请已提交", 201);
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "申请失败", 500);
  }
}

/** 撤回本人合作申请。 */
export async function DELETE(_request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id: projectId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, "项目 ID 无效", 400);
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  const { error } = await supabase
    .from("project_applications")
    .delete()
    .eq("project_id", projectId)
    .eq("applicant_id", session.user.id);
  if (error) return apiError("WITHDRAW_FAILED", error.message, 400);

  await writeAuditLog({
    actorId: session.user.id,
    action: "project.withdraw",
    targetType: "project",
    targetId: projectId,
  });

  return apiSuccess({ projectId }, "已撤回合作申请");
}
