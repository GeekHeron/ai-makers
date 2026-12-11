import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { supportsMatchingV2 } from "@/lib/data/matching";
import { getRequestById } from "@/lib/data/market";
import { requestApplySchema } from "@/lib/validations/market";
import { createNotification } from "@/lib/data/notifications";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };
const UUID_RE = /^[0-9a-f-]{36}$/i;

export async function POST(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "需求 ID 无效", 400);
  const limit = rateLimit(`request-apply:${clientIdentifier(request)}`, 20, 60_000);
  if (!limit.allowed) return apiError(ERROR_CODES.RATE_LIMITED, `操作过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();
  if (!(await supportsMatchingV2(supabase))) {
    return apiError("MIGRATION_REQUIRED", "请先执行 0009 迁移以启用服务商申请", 503);
  }

  try {
    const item = await getRequestById(supabase, id, session.user.id);
    if (!item) return apiError(ERROR_CODES.NOT_FOUND, "需求不存在或无权访问", 404);
    if (item.status !== "approved") return apiError(ERROR_CODES.FORBIDDEN, "该需求暂不可申请", 403);
    if (item.user_id === session.user.id) return apiError(ERROR_CODES.FORBIDDEN, "不能申请自己发布的需求", 403);

    const parsed = requestApplySchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const { data, error } = await supabase
      .from("market_request_applications")
      .insert({ request_id: id, applicant_id: session.user.id, message: parsed.data.message })
      .select("id, status, created_at")
      .single();
    if (error) {
      if (error.code === "23505") return apiError("ALREADY_APPLIED", "你已申请过该需求", 409);
      return apiError("CREATE_FAILED", error.message, 400);
    }

    await createNotification({
      userId: item.user_id,
      type: "application",
      title: "有服务商申请了你的需求",
      content: item.title,
      link: `/market/${id}`,
    });
    await writeAuditLog({
      actorId: session.user.id,
      action: "request_application.create",
      targetType: "market_request",
      targetId: id,
    });
    return apiSuccess({ application: data }, "申请已提交，等待需求方处理", 201);
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "提交失败", 500);
  }
}

export async function DELETE(_request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();
  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "需求 ID 无效", 400);

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();
  const { error } = await supabase
    .from("market_request_applications")
    .delete()
    .eq("request_id", id)
    .eq("applicant_id", session.user.id);
  if (error) return apiError(ERROR_CODES.INTERNAL_ERROR, error.message, 500);
  return apiSuccess({ requestId: id }, "已撤回申请");
}
