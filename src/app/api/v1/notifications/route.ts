import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { listNotifications, markNotificationsRead } from "@/lib/data/notifications";
import { z } from "zod";

export const dynamic = "force-dynamic";

const readSchema = z.object({ ids: z.array(z.string().uuid()).max(100).optional() });

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();
  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  const params = request.nextUrl.searchParams;
  const page = Math.max(1, Number(params.get("page") ?? 1) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(params.get("pageSize") ?? 20) || 20));
  const unreadOnly = params.get("unread") === "1";

  try {
    const result = await listNotifications(supabase, session.user.id, { page, pageSize, unreadOnly });
    return apiSuccess(result, "获取成功");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "查询失败", 500);
  }
}

export async function PATCH(request: NextRequest) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();
  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  try {
    const payload = await readJson(request);
    const parsed = readSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }
    const updated = await markNotificationsRead(supabase, session.user.id, parsed.data.ids);
    return apiSuccess({ updated }, "已标记为已读");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "操作失败", 500);
  }
}
