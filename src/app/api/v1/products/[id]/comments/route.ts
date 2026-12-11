import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { rateLimit } from "@/lib/api/rate-limit";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { productCommentSchema } from "@/lib/validations/product";
import { listProductComments } from "@/lib/data/products";
import { createNotification } from "@/lib/data/notifications";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const { id } = await context.params;
  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();
  try {
    const comments = await listProductComments(supabase, id);
    return apiSuccess({ comments }, "获取成功");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "查询失败", 500);
  }
}

export async function POST(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id: productId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(productId)) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, "产品 ID 无效", 400);
  }

  const limit = rateLimit(`product-comment:${session.user.id}`, 20, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `评论过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  try {
    const payload = await readJson(request);
    const parsed = productCommentSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const supabase = await getSupabaseServerClient();
    if (!supabase) return serviceUnavailableError();

    const { data: product, error: productError } = await supabase
      .from("products")
      .select("id, owner_id, status, name")
      .eq("id", productId)
      .is("deleted_at", null)
      .maybeSingle();
    if (productError) return apiError(ERROR_CODES.INTERNAL_ERROR, productError.message, 500);
    if (!product || product.status !== "approved") {
      return apiError("PRODUCT_NOT_COMMENTABLE", "该产品当前不允许评论", 403);
    }

    if (parsed.data.parent_id) {
      const { data: parent } = await supabase
        .from("product_comments")
        .select("id")
        .eq("id", parsed.data.parent_id)
        .eq("product_id", productId)
        .maybeSingle();
      if (!parent) return apiError(ERROR_CODES.VALIDATION_ERROR, "父评论不存在", 400);
    }

    const { data, error } = await supabase
      .from("product_comments")
      .insert({
        product_id: productId,
        author_id: session.user.id,
        content: parsed.data.content,
        parent_id: parsed.data.parent_id ?? null,
      })
      .select("id, product_id, author_id, parent_id, content, is_deleted, created_at")
      .single();

    if (error) return apiError("COMMENT_FAILED", error.message, 400);

    if (product.owner_id !== session.user.id) {
      await createNotification({
        userId: product.owner_id,
        type: "comment",
        title: "你的产品收到新评论",
        content: `${session.profile?.display_name ?? "一位创客"}：${parsed.data.content.slice(0, 80)}`,
        link: `/products/${productId}`,
      });
    }

    await writeAuditLog({
      actorId: session.user.id,
      action: "product_comment.create",
      targetType: "product",
      targetId: productId,
      detail: { commentId: data.id },
    });

    return apiSuccess({ comment: data }, "评论已发布", 201);
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "评论失败", 500);
  }
}
