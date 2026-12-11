import type { NextRequest } from "next/server";
import { getCurrentSession, isPrivileged } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { listProjectApplications } from "@/lib/data/projects";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

/** 项目负责人查看本项目的申请列表（RLS 已限制仅 owner 可读）。 */
export async function GET(_request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id: projectId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, "项目 ID 无效", 400);
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  const { data: project } = await supabase
    .from("projects")
    .select("id, owner_id")
    .eq("id", projectId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!project) return apiError(ERROR_CODES.NOT_FOUND, "项目不存在", 404);
  if (project.owner_id !== session.user.id && !isPrivileged(session.profile)) {
    return apiError(ERROR_CODES.FORBIDDEN, "只有项目负责人可以查看申请列表", 403);
  }

  try {
    const applications = await listProjectApplications(supabase, projectId);
    return apiSuccess({ applications }, "获取成功");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "查询失败", 500);
  }
}
