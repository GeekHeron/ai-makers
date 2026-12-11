import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { createServiceSchema, marketQuerySchema } from "@/lib/validations/market";
import { getServiceById, listServices } from "@/lib/data/market";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();

  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = marketQuerySchema.safeParse(params);
  if (!parsed.success) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
  }

  const session = await getCurrentSession();
  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  try {
    const result = await listServices(supabase, { ...parsed.data, viewerId: session?.user.id ?? null });
    return apiSuccess(result, "获取成功");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "查询失败", 500);
  }
}

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const limit = rateLimit(`service-create:${clientIdentifier(request)}`, 10, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `发布过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  try {
    const payload = await readJson(request);
    const parsed = createServiceSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const supabase = await getSupabaseServerClient();
    if (!supabase) return serviceUnavailableError();

    const input = parsed.data;
    const { data, error } = await supabase
      .from("services")
      .insert({
        provider_id: session.user.id,
        title: input.title,
        category: input.category,
        description: input.description,
        price_info: input.price_info ?? null,
        price_cents: input.price_cents ?? null,
      })
      .select("id")
      .single();

    if (error) return apiError("CREATE_FAILED", error.message, 400);

    await writeAuditLog({
      actorId: session.user.id,
      action: "service.create",
      targetType: "service",
      targetId: data.id,
      detail: { title: input.title },
    });

    const service = await getServiceById(supabase, data.id, session.user.id);
    return apiSuccess({ service }, "发布成功，服务已进入审核队列", 201);
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "发布失败", 500);
  }
}
