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
import { updateProductSchema } from "@/lib/validations/product";
import { getProductBySlug, listProductComments, listProductUpdates, supportsProductV2 } from "@/lib/data/products";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

function invalidId() {
  return apiError(ERROR_CODES.VALIDATION_ERROR, "产品 ID 无效", 400);
}

export async function GET(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const { id } = await context.params;

  const session = await getCurrentSession();
  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  try {
    let product = await getProductBySlug(supabase, id, session?.user.id ?? null);
    if (!product && /^[0-9a-f-]{36}$/i.test(id)) {
      const { data } = await supabase.from("products").select("slug").eq("id", id).maybeSingle();
      if (data?.slug) product = await getProductBySlug(supabase, data.slug, session?.user.id ?? null);
    }
    if (!product) return apiError(ERROR_CODES.NOT_FOUND, "产品不存在或无权访问", 404);

    const admin = getSupabaseAdminClient();
    if (admin) {
      await admin.from("products").update({ view_count: product.view_count + 1 }).eq("id", product.id);
    }

    const comments = await listProductComments(supabase, product.id);
    const updates = await listProductUpdates(supabase, product.id);
    return apiSuccess(
      { product: { ...product, view_count: product.view_count + 1 }, comments, updates },
      "获取成功",
    );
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

  const limit = rateLimit(`product-update:${clientIdentifier(request)}`, 30, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `操作过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  const { data: existing, error: findError } = await supabase
    .from("products")
    .select("id, owner_id, status")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (findError) return apiError(ERROR_CODES.INTERNAL_ERROR, findError.message, 500);
  if (!existing) return apiError(ERROR_CODES.NOT_FOUND, "产品不存在", 404);
  if (existing.owner_id !== session.user.id && !isPrivileged(session.profile)) {
    return apiError(ERROR_CODES.FORBIDDEN, "只能编辑自己的产品", 403);
  }

  try {
    const payload = await readJson(request);
    const parsed = updateProductSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const input = parsed.data;
    const fields: Record<string, unknown> = {};
    const keys = ["name", "description", "content", "category", "website_url", "logo_url", "cover_url", "video_url", "tags"] as const;
    for (const key of keys) {
      if (input[key] !== undefined) fields[key] = input[key];
    }
    if (await supportsProductV2(supabase)) {
      for (const key of ["screenshots", "features", "use_cases"] as const) {
        if (input[key] !== undefined) fields[key] = input[key];
      }
    }

    if (Object.keys(fields).length === 0) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, "没有需要更新的字段", 400);
    }

    const { error } = await supabase.from("products").update(fields).eq("id", id);
    if (error) return apiError("UPDATE_FAILED", error.message, 400);

    const admin = getSupabaseAdminClient();
    if (admin && existing.status === "approved") {
      await admin.from("products").update({ status: "pending" }).eq("id", id);
    }

    await writeAuditLog({
      actorId: session.user.id,
      action: "product.update",
      targetType: "product",
      targetId: id,
      detail: { fields: Object.keys(fields), resubmitted: existing.status === "approved" },
    });

    const { data: updated } = await supabase.from("products").select("slug").eq("id", id).single();
    const product = updated ? await getProductBySlug(supabase, updated.slug, session.user.id) : null;
    return apiSuccess({ product }, existing.status === "approved" ? "已更新，产品将重新审核" : "已保存");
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
    .from("products")
    .select("owner_id")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!existing) return apiError(ERROR_CODES.NOT_FOUND, "产品不存在", 404);
  if (existing.owner_id !== session.user.id && !isPrivileged(session.profile)) {
    return apiError(ERROR_CODES.FORBIDDEN, "只能删除自己的产品", 403);
  }

  const { error } = await supabase
    .from("products")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return apiError("DELETE_FAILED", error.message, 400);

  await writeAuditLog({
    actorId: session.user.id,
    action: "product.delete",
    targetType: "product",
    targetId: id,
  });

  return apiSuccess({ id }, "产品已删除");
}
