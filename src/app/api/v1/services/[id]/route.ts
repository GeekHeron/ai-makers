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
import { updateServiceSchema } from "@/lib/validations/market";
import { getServiceById } from "@/lib/data/market";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };
const UUID_RE = /^[0-9a-f-]{36}$/i;

export async function GET(_request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "服务 ID 无效", 400);

  const session = await getCurrentSession();
  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  try {
    const service = await getServiceById(supabase, id, session?.user.id ?? null);
    if (!service) return apiError(ERROR_CODES.NOT_FOUND, "服务不存在或无权访问", 404);
    return apiSuccess({ service }, "获取成功");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "查询失败", 500);
  }
}

export async function PATCH(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "服务 ID 无效", 400);

  const limit = rateLimit(`service-update:${clientIdentifier(request)}`, 30, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `操作过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  const { data: existing, error: findError } = await supabase
    .from("services")
    .select("id, provider_id, status")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (findError) return apiError(ERROR_CODES.INTERNAL_ERROR, findError.message, 500);
  if (!existing) return apiError(ERROR_CODES.NOT_FOUND, "服务不存在", 404);
  if (existing.provider_id !== session.user.id && !isPrivileged(session.profile)) {
    return apiError(ERROR_CODES.FORBIDDEN, "只能编辑自己的服务", 403);
  }

  try {
    const payload = await readJson(request);
    const parsed = updateServiceSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const input = parsed.data;
    const fields: Record<string, unknown> = {};
    const keys = ["title", "description", "category", "price_info", "price_cents"] as const;
    for (const key of keys) {
      if (input[key] !== undefined) fields[key] = input[key];
    }
    if (Object.keys(fields).length === 0) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, "没有需要更新的字段", 400);
    }

    const { error } = await supabase.from("services").update(fields).eq("id", id);
    if (error) return apiError("UPDATE_FAILED", error.message, 400);

    const admin = getSupabaseAdminClient();
    if (admin && existing.status === "approved") {
      await admin.from("services").update({ status: "pending" }).eq("id", id);
    }

    await writeAuditLog({
      actorId: session.user.id,
      action: "service.update",
      targetType: "service",
      targetId: id,
      detail: { fields: Object.keys(fields), resubmitted: existing.status === "approved" },
    });

    const service = await getServiceById(supabase, id, session.user.id);
    return apiSuccess({ service }, existing.status === "approved" ? "已更新，服务将重新审核" : "已保存");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "更新失败", 500);
  }
}

export async function DELETE(_request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "服务 ID 无效", 400);

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  const { data: existing } = await supabase
    .from("services")
    .select("provider_id")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!existing) return apiError(ERROR_CODES.NOT_FOUND, "服务不存在", 404);
  if (existing.provider_id !== session.user.id && !isPrivileged(session.profile)) {
    return apiError(ERROR_CODES.FORBIDDEN, "只能删除自己的服务", 403);
  }

  const { error } = await supabase
    .from("services")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return apiError("DELETE_FAILED", error.message, 400);

  await writeAuditLog({
    actorId: session.user.id,
    action: "service.delete",
    targetType: "service",
    targetId: id,
  });

  return apiSuccess({ id }, "服务已删除");
}
