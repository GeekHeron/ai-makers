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
import { updatePostSchema } from "@/lib/validations/post";
import { getPostById, listComments, syncPostTags } from "@/lib/data/posts";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

function invalidId() {
  return apiError(ERROR_CODES.VALIDATION_ERROR, "帖子 ID 无效", 400);
}

export async function GET(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return invalidId();

  const session = await getCurrentSession();
  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  try {
    const post = await getPostById(supabase, id, session?.user.id ?? null);
    if (!post) return apiError(ERROR_CODES.NOT_FOUND, "帖子不存在或无权访问", 404);

    // 浏览数由服务端可信更新，客户端无写权限。
    const admin = getSupabaseAdminClient();
    if (admin) {
      await admin.from("posts").update({ view_count: post.view_count + 1 }).eq("id", id);
    }

    const comments = await listComments(supabase, id);
    return apiSuccess({ post: { ...post, view_count: post.view_count + 1 }, comments }, "获取成功");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "查询失败", 500);
  }
}

export async function PATCH(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return invalidId();

  const limit = rateLimit(`post-update:${clientIdentifier(request)}`, 30, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `操作过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  const { data: existing, error: findError } = await supabase
    .from("posts")
    .select("id, author_id, status, title, content, excerpt, cover_url, category_id")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (findError) return apiError(ERROR_CODES.INTERNAL_ERROR, findError.message, 500);
  if (!existing) return apiError(ERROR_CODES.NOT_FOUND, "帖子不存在", 404);
  if (existing.author_id !== session.user.id && !isPrivileged(session.profile)) {
    return apiError(ERROR_CODES.FORBIDDEN, "只能编辑自己的帖子", 403);
  }

  try {
    const payload = await readJson(request);
    const parsed = updatePostSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const input = parsed.data;
    const fields: Record<string, unknown> = {};
    if (input.title !== undefined) fields.title = input.title;
    if (input.content !== undefined) fields.content = input.content;
    if (input.excerpt !== undefined) fields.excerpt = input.excerpt;
    if (input.cover_url !== undefined) fields.cover_url = input.cover_url;
    if (input.category_id !== undefined) fields.category_id = input.category_id;

    if (Object.keys(fields).length === 0 && input.tag_ids === undefined) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, "没有需要更新的字段", 400);
    }

    if (Object.keys(fields).length > 0) {
      const { error } = await supabase.from("posts").update(fields).eq("id", id);
      if (error) return apiError("UPDATE_FAILED", error.message, 400);

      // 内容变更后回到待审核队列，避免"先过审再改内容"绕过审核。
      const admin = getSupabaseAdminClient();
      if (admin && existing.status === "approved") {
        await admin.from("posts").update({ status: "pending" }).eq("id", id);
      }
    }

    if (input.tag_ids !== undefined) {
      await syncPostTags(supabase, id, [...new Set(input.tag_ids)]);
    }

    await writeAuditLog({
      actorId: session.user.id,
      action: "post.update",
      targetType: "post",
      targetId: id,
      detail: { fields: Object.keys(fields), resubmitted: existing.status === "approved" },
    });

    const post = await getPostById(supabase, id, session.user.id);
    return apiSuccess({ post }, existing.status === "approved" ? "已更新，内容将重新审核" : "已保存");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "更新失败", 500);
  }
}

export async function DELETE(_request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return invalidId();

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  const { data: existing } = await supabase
    .from("posts")
    .select("author_id")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!existing) return apiError(ERROR_CODES.NOT_FOUND, "帖子不存在", 404);
  if (existing.author_id !== session.user.id && !isPrivileged(session.profile)) {
    return apiError(ERROR_CODES.FORBIDDEN, "只能删除自己的帖子", 403);
  }

  const { error } = await supabase
    .from("posts")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return apiError("DELETE_FAILED", error.message, 400);

  await writeAuditLog({
    actorId: session.user.id,
    action: "post.delete",
    targetType: "post",
    targetId: id,
  });

  return apiSuccess({ id }, "帖子已删除");
}
