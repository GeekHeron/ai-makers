import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { createProductSchema, productQuerySchema } from "@/lib/validations/product";
import { getProductBySlug, listProducts, makeSlug, supportsProductV2 } from "@/lib/data/products";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();

  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = productQuerySchema.safeParse(params);
  if (!parsed.success) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
  }

  const session = await getCurrentSession();
  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  try {
    const result = await listProducts(supabase, { ...parsed.data, viewerId: session?.user.id ?? null });
    return apiSuccess(result, "获取成功");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "查询失败", 500);
  }
}

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const limit = rateLimit(`product-create:${clientIdentifier(request)}`, 10, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `发布过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  try {
    const payload = await readJson(request);
    const parsed = createProductSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const supabase = await getSupabaseServerClient();
    if (!supabase) return serviceUnavailableError();

    const input = parsed.data;
    const v2 = await supportsProductV2(supabase);
    const insert: Record<string, unknown> = {
      owner_id: session.user.id,
      name: input.name,
      slug: makeSlug(input.name),
      category: input.category,
      description: input.description,
      content: input.content ?? null,
      website_url: input.website_url ?? null,
      logo_url: input.logo_url ?? null,
      cover_url: input.cover_url ?? null,
      video_url: input.video_url ?? null,
      tags: input.tags ?? [],
    };
    if (v2) {
      insert.screenshots = input.screenshots ?? [];
      insert.features = input.features ?? [];
      insert.use_cases = input.use_cases ?? [];
    }
    const { data, error } = await supabase.from("products").insert(insert).select("id, slug").single();

    if (error) return apiError("CREATE_FAILED", error.message, 400);

    await writeAuditLog({
      actorId: session.user.id,
      action: "product.create",
      targetType: "product",
      targetId: data.id,
      detail: { name: input.name },
    });

    const product = await getProductBySlug(supabase, data.slug, session.user.id);
    const droppedMedia = !v2 && Boolean((input.screenshots?.length ?? 0) + (input.features?.length ?? 0) + (input.use_cases?.length ?? 0));
    return apiSuccess(
      { product },
      droppedMedia
        ? "发布成功，已进入审核队列；截图与结构化字段需执行 0008 迁移后才会保存"
        : "发布成功，产品已进入审核队列",
      201,
    );
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "发布失败", 500);
  }
}
