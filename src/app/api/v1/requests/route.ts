import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { createRequestSchema, marketQuerySchema } from "@/lib/validations/market";
import { getRequestById, listRequests } from "@/lib/data/market";
import { supportsMatchingV2 } from "@/lib/data/matching";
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
    const result = await listRequests(supabase, { ...parsed.data, viewerId: session?.user.id ?? null });
    return apiSuccess(result, "获取成功");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "查询失败", 500);
  }
}

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const limit = rateLimit(`request-create:${clientIdentifier(request)}`, 10, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `发布过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  try {
    const payload = await readJson(request);
    const parsed = createRequestSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const supabase = await getSupabaseServerClient();
    if (!supabase) return serviceUnavailableError();

    const input = parsed.data;
    const insert: Record<string, unknown> = {
      user_id: session.user.id,
      title: input.title,
      category: input.category,
      description: input.description,
      budget: input.budget ?? null,
    };
    if (await supportsMatchingV2(supabase)) {
      insert.tech_requirements = input.tech_requirements ?? [];
      insert.project_duration = input.project_duration ?? null;
    }
    const { data, error } = await supabase.from("market_requests").insert(insert).select("id").single();

    if (error) return apiError("CREATE_FAILED", error.message, 400);

    await writeAuditLog({
      actorId: session.user.id,
      action: "request.create",
      targetType: "market_request",
      targetId: data.id,
      detail: { title: input.title },
    });

    const requestItem = await getRequestById(supabase, data.id, session.user.id);
    return apiSuccess({ request: requestItem }, "发布成功，需求已进入审核队列", 201);
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "发布失败", 500);
  }
}
