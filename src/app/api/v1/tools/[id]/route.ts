import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { serviceUnavailableError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { getToolBySlug, listToolReviews } from "@/lib/data/tools";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

/** 按 slug 或 UUID 读取工具详情及评价列表。 */
export async function GET(_request: NextRequest, context: Context) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const { id } = await context.params;

  const session = await getCurrentSession();
  const supabase = await getSupabaseServerClient();
  if (!supabase) return serviceUnavailableError();

  try {
    const isUuid = /^[0-9a-f-]{36}$/i.test(id);
    let tool = await getToolBySlug(supabase, id, session?.user.id ?? null);
    if (!tool && isUuid) {
      // slug 未命中时，按 UUID 反查 slug
      const { data } = await supabase.from("ai_tools").select("slug").eq("id", id).maybeSingle();
      if (data?.slug) tool = await getToolBySlug(supabase, data.slug, session?.user.id ?? null);
    }
    if (!tool) return apiError(ERROR_CODES.NOT_FOUND, "工具不存在或无权访问", 404);

    const reviews = await listToolReviews(supabase, tool.id);
    return apiSuccess({ tool, reviews }, "获取成功");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "查询失败", 500);
  }
}
