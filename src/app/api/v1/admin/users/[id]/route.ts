import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api/admin-guard";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { readJson } from "@/lib/api/guards";
import { updateUserSchema } from "@/lib/validations/admin";
import { updateUserSensitive } from "@/lib/data/admin";
import { writeAuditLog } from "@/lib/data/audit";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };
const UUID_RE = /^[0-9a-f-]{36}$/i;

/** 更新用户角色/封禁/认证状态：仅超级管理员可执行。 */
export async function PATCH(request: NextRequest, context: Context) {
  // 超级管理员专用：needSuper=true
  const { ctx, error } = await requireAdmin(true);
  if (error) return error;

  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "用户 ID 无效", 400);

  const limit = rateLimit(`admin-user-update:${clientIdentifier(request)}`, 30, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `操作过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  try {
    const payload = await readJson(request);
    const parsed = updateUserSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const fields = parsed.data;
    if (Object.keys(fields).length === 0) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, "没有需要更新的字段", 400);
    }

    // 防止超级管理员把自己降级/封禁导致后台锁死。
    if (id === ctx!.session.user.id) {
      if (fields.role && fields.role !== "admin") {
        return apiError(ERROR_CODES.FORBIDDEN, "不能降低自己的管理员角色", 403);
      }
      if (fields.is_banned === true) {
        return apiError(ERROR_CODES.FORBIDDEN, "不能封禁自己", 403);
      }
    }

    // 敏感字段守卫触发器依赖 auth.uid() 识别管理员，必须用携带用户会话的客户端写入。
    const supabase = await getSupabaseServerClient();
    if (!supabase) return apiError("SERVICE_NOT_CONFIGURED", "无法建立用户会话客户端", 503);
    await updateUserSensitive(supabase, id, fields);

    await writeAuditLog({
      actorId: ctx!.session.user.id,
      action: "admin.user.update",
      targetType: "user",
      targetId: id,
      detail: fields,
    });

    return apiSuccess({ id }, "用户资料已更新");
  } catch (err) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, err instanceof Error ? err.message : "更新失败", 500);
  }
}
