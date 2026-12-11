import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { createPostSchema, postQuerySchema } from "@/lib/validations/post";
import { getPostById, listPosts, syncPostTags } from "@/lib/data/posts";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();

  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = postQuerySchema.safeParse(params);
  if (!parsed.success) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
  }

  const session = await getCurrentSession();
  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  try {
    const result = await listPosts(supabase, { ...parsed.data, viewerId: session?.user.id ?? null });
    return apiSuccess(result, "获取成功");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "查询失败", 500);
  }
}

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const limit = rateLimit(`post-create:${clientIdentifier(request)}`, 10, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `发布过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  try {
    const payload = await readJson(request);
    const parsed = createPostSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const supabase = await getSupabaseServerClient();
    if (!supabase) return serviceUnavailableError();

    const input = parsed.data;
    const { data, error } = await supabase
      .from("posts")
      .insert({
        author_id: session.user.id,
        title: input.title,
        content: input.content,
        excerpt: input.excerpt ?? input.content.replace(/[#*`>\[\]()!]/g, "").slice(0, 180),
        cover_url: input.cover_url ?? null,
        category_id: input.category_id ?? null,
      })
      .select("id")
      .single();

    if (error) return apiError("CREATE_FAILED", error.message, 400);

    if (input.tag_ids?.length) {
      await syncPostTags(supabase, data.id, [...new Set(input.tag_ids)]);
    }

    await writeAuditLog({
      actorId: session.user.id,
      action: "post.create",
      targetType: "post",
      targetId: data.id,
      detail: { title: input.title },
    });

    const post = await getPostById(supabase, data.id, session.user.id);
    return apiSuccess({ post }, "发布成功，内容已进入审核队列", 201);
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "发布失败", 500);
  }
}
