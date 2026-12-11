import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { listProductUpdates, supportsProductV2 } from "@/lib/data/products";
import { productUpdateSchema } from "@/lib/validations/product";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, "产品 ID 无效", 400);
  }
  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();
  const updates = await listProductUpdates(supabase, id);
  return apiSuccess({ updates }, "获取成功");
}

export async function POST(request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, "产品 ID 无效", 400);
  }
  const limit = rateLimit(`product-update-log:${clientIdentifier(request)}`, 20, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `操作过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();
  if (!(await supportsProductV2(supabase))) {
    return apiError("MIGRATION_REQUIRED", "请先执行 0008 迁移以启用产品更新日志", 503);
  }

  const { data: product } = await supabase.from("products").select("owner_id, deleted_at").eq("id", id).maybeSingle();
  if (!product || product.deleted_at) return apiError(ERROR_CODES.NOT_FOUND, "产品不存在", 404);
  if (product.owner_id !== session.user.id) {
    return apiError(ERROR_CODES.FORBIDDEN, "只有开发者可以发布更新记录", 403);
  }

  try {
    const parsed = productUpdateSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }
    const { data, error } = await supabase
      .from("product_updates")
      .insert({
        product_id: id,
        version: parsed.data.version?.trim() || null,
        title: parsed.data.title,
        content: parsed.data.content,
      })
      .select("id, product_id, version, title, content, created_at")
      .single();
    if (error) return apiError("CREATE_FAILED", error.message, 400);

    await writeAuditLog({
      actorId: session.user.id,
      action: "product.update_log",
      targetType: "product",
      targetId: id,
      detail: { version: parsed.data.version ?? null, title: parsed.data.title },
    });
    return apiSuccess({ update: data }, "更新记录已发布", 201);
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "发布失败", 500);
  }
}
