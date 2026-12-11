import { getCurrentSession, isPrivileged } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { listRequestApplications, supportsMatchingV2 } from "@/lib/data/matching";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "需求 ID 无效", 400);

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();
  if (!(await supportsMatchingV2(supabase))) {
    return apiError("MIGRATION_REQUIRED", "请先执行 0009 迁移以启用服务商申请", 503);
  }

  const { data: requestItem } = await supabase.from("market_requests").select("user_id").eq("id", id).maybeSingle();
  if (!requestItem) return apiError(ERROR_CODES.NOT_FOUND, "需求不存在", 404);
  if (requestItem.user_id !== session.user.id && !isPrivileged(session.profile)) {
    return apiError(ERROR_CODES.FORBIDDEN, "只有需求方可以查看申请列表", 403);
  }

  const applications = await listRequestApplications(supabase, id, session.user.id);
  return apiSuccess({ applications }, "获取成功");
}
