import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { getUsageSummary } from "@/lib/data/ai";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  try {
    const summary = await getUsageSummary(supabase, session.user.id);
    return apiSuccess({ summary }, "获取成功");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "查询失败", 500);
  }
}
