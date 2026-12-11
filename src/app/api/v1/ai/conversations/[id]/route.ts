import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { updateConversationSchema } from "@/lib/validations/ai";
import {
  deleteConversation,
  getConversation,
  listMessages,
  renameConversation,
} from "@/lib/data/ai";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };
const UUID_RE = /^[0-9a-f-]{36}$/i;

export async function GET(_request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "会话 ID 无效", 400);

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  try {
    const conversation = await getConversation(supabase, id, session.user.id);
    if (!conversation) return apiError(ERROR_CODES.NOT_FOUND, "会话不存在", 404);
    const messages = await listMessages(supabase, id);
    return apiSuccess({ conversation, messages }, "获取成功");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "查询失败", 500);
  }
}

export async function PATCH(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "会话 ID 无效", 400);

  try {
    const payload = await readJson(request);
    const parsed = updateConversationSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const supabase = await getSupabaseServerClient();
    if (!supabase) return serviceUnavailableError();

    const conversation = await renameConversation(supabase, id, session.user.id, parsed.data.title);
    if (!conversation) return apiError(ERROR_CODES.NOT_FOUND, "会话不存在", 404);
    return apiSuccess({ conversation }, "已重命名");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "更新失败", 500);
  }
}

export async function DELETE(_request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "会话 ID 无效", 400);

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  try {
    const deleted = await deleteConversation(supabase, id, session.user.id);
    if (!deleted) return apiError(ERROR_CODES.NOT_FOUND, "会话不存在", 404);

    await writeAuditLog({
      actorId: session.user.id,
      action: "ai.conversation.delete",
      targetType: "ai_conversation",
      targetId: id,
    });
    return apiSuccess({ id }, "会话已删除");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "删除失败", 500);
  }
}
