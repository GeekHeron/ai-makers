import type { NextRequest } from "next/server";
import { getCurrentSession, isPrivileged } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import {
  getSupabaseAdminClient,
  getSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { updateProjectSchema } from "@/lib/validations/project";
import { getProjectById } from "@/lib/data/projects";
import { supportsMatchingV2 } from "@/lib/data/matching";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

const UUID_RE = /^[0-9a-f-]{36}$/i;

export async function GET(_request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "项目 ID 无效", 400);

  const session = await getCurrentSession();
  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  try {
    const project = await getProjectById(supabase, id, session?.user.id ?? null);
    if (!project) return apiError(ERROR_CODES.NOT_FOUND, "项目不存在或无权访问", 404);
    return apiSuccess({ project }, "获取成功");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "查询失败", 500);
  }
}

export async function PATCH(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "项目 ID 无效", 400);

  const limit = rateLimit(`project-update:${clientIdentifier(request)}`, 30, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `操作过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  const { data: existing, error: findError } = await supabase
    .from("projects")
    .select("id, owner_id, status")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (findError) return apiError(ERROR_CODES.INTERNAL_ERROR, findError.message, 500);
  if (!existing) return apiError(ERROR_CODES.NOT_FOUND, "项目不存在", 404);
  if (existing.owner_id !== session.user.id && !isPrivileged(session.profile)) {
    return apiError(ERROR_CODES.FORBIDDEN, "只能编辑自己的项目", 403);
  }

  try {
    const payload = await readJson(request);
    const parsed = updateProjectSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const input = parsed.data;
    const fields: Record<string, unknown> = {};
    const keys = ["title", "description", "stage", "industry", "budget", "cooperation_type", "roles"] as const;
    for (const key of keys) {
      if (input[key] !== undefined) fields[key] = input[key];
    }
    if ((await supportsMatchingV2(supabase)) && input.tech_requirements !== undefined) {
      fields.tech_requirements = input.tech_requirements;
    }
    if (Object.keys(fields).length === 0) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, "没有需要更新的字段", 400);
    }

    const { error } = await supabase.from("projects").update(fields).eq("id", id);
    if (error) return apiError("UPDATE_FAILED", error.message, 400);

    // 已审核项目内容变更后需重新审核（服务角色绕过状态守卫触发器）。
    const admin = getSupabaseAdminClient();
    if (admin && existing.status === "approved") {
      await admin.from("projects").update({ status: "pending" }).eq("id", id);
    }

    await writeAuditLog({
      actorId: session.user.id,
      action: "project.update",
      targetType: "project",
      targetId: id,
      detail: { fields: Object.keys(fields), resubmitted: existing.status === "approved" },
    });

    const project = await getProjectById(supabase, id, session.user.id);
    return apiSuccess({ project }, existing.status === "approved" ? "已更新，项目将重新审核" : "已保存");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "更新失败", 500);
  }
}

export async function DELETE(_request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "项目 ID 无效", 400);

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  const { data: existing } = await supabase
    .from("projects")
    .select("owner_id")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!existing) return apiError(ERROR_CODES.NOT_FOUND, "项目不存在", 404);
  if (existing.owner_id !== session.user.id && !isPrivileged(session.profile)) {
    return apiError(ERROR_CODES.FORBIDDEN, "只能删除自己的项目", 403);
  }

  const { error } = await supabase
    .from("projects")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return apiError("DELETE_FAILED", error.message, 400);

  await writeAuditLog({
    actorId: session.user.id,
    action: "project.delete",
    targetType: "project",
    targetId: id,
  });

  return apiSuccess({ id }, "项目已删除");
}
