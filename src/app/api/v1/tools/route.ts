import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { createToolSchema, toolQuerySchema } from "@/lib/validations/tool";
import { getToolBySlug, listTools, makeSlug } from "@/lib/data/tools";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();

  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = toolQuerySchema.safeParse(params);
  if (!parsed.success) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
  }

  const session = await getCurrentSession();
  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  try {
    const { editor_pick, ...rest } = parsed.data;
    const result = await listTools(supabase, {
      ...rest,
      editorPick: editor_pick,
      viewerId: session?.user.id ?? null,
    });
    return apiSuccess(result, "获取成功");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "查询失败", 500);
  }
}

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const limit = rateLimit(`tool-submit:${clientIdentifier(request)}`, 10, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `提交过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  try {
    const payload = await readJson(request);
    const parsed = createToolSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const supabase = await getSupabaseServerClient();
    if (!supabase) return serviceUnavailableError();

    const input = parsed.data;
    const { data, error } = await supabase
      .from("ai_tools")
      .insert({
        name: input.name,
        slug: makeSlug(input.name),
        description: input.description,
        website_url: input.website_url,
        logo_url: input.logo_url ?? null,
        category_id: input.category_id ?? null,
        pricing_type: input.pricing_type,
        price_info: input.price_info ?? null,
        submitted_by: session.user.id,
      })
      .select("id, slug")
      .single();

    if (error) return apiError("CREATE_FAILED", error.message, 400);

    await writeAuditLog({
      actorId: session.user.id,
      action: "tool.create",
      targetType: "tool",
      targetId: data.id,
      detail: { name: input.name },
    });

    const tool = await getToolBySlug(supabase, data.slug, session.user.id);
    return apiSuccess({ tool }, "提交成功，工具已进入审核队列", 201);
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "提交失败", 500);
  }
}
