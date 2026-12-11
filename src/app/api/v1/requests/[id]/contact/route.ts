import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseAdminClient, getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { getRequestById } from "@/lib/data/market";
import { getUserContact, supportsMatchingV2 } from "@/lib/data/matching";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

/** 只有需求方本人或「申请已被接受」的服务商可查看联系方式。 */
export async function GET(_request: Request, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "需求 ID 无效", 400);

  const supabase = await getSupabaseServerClient();
  const admin = getSupabaseAdminClient();
  if (!supabase || !admin) return serviceUnavailableError();
  if (!(await supportsMatchingV2(supabase))) {
    return apiError("MIGRATION_REQUIRED", "请先执行 0009 迁移以启用受控联系方式", 503);
  }

  const item = await getRequestById(supabase, id, session.user.id);
  if (!item) return apiError(ERROR_CODES.NOT_FOUND, "需求不存在或无权访问", 404);

  if (item.user_id !== session.user.id) {
    const { data: application } = await supabase
      .from("market_request_applications")
      .select("status")
      .eq("request_id", id)
      .eq("applicant_id", session.user.id)
      .maybeSingle();
    if (application?.status !== "accepted") {
      return apiError(ERROR_CODES.FORBIDDEN, "申请被接受后才可查看联系方式", 403);
    }
  }

  const contact = await getUserContact(admin, item.user_id);
  return apiSuccess({ contact, publisherName: item.requester?.display_name ?? "需求方" }, "获取成功");
}
