import type { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { listPosts } from "@/lib/data/posts";
import { listTools } from "@/lib/data/tools";
import { listProducts } from "@/lib/data/products";
import { listProjects } from "@/lib/data/projects";
import { listServices, listRequests } from "@/lib/data/market";
import type { SearchItem } from "@/types";

export const dynamic = "force-dynamic";

/** 全站搜索：只返回数据库中已审核通过的内容。 */
export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) return apiError("SERVICE_NOT_CONFIGURED", "尚未配置 Supabase", 503);
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 100);
  const supabase = await getSupabaseServerClient();
  if (!supabase) return apiError("INTERNAL_ERROR", "无法建立数据库连接", 500);

  try {
    const [posts, tools, products, projects, services, requests] = await Promise.all([
      listPosts(supabase, { q: q || undefined, pageSize: 30 }),
      listTools(supabase, { q: q || undefined, pageSize: 30 }),
      listProducts(supabase, { q: q || undefined, pageSize: 30 }),
      listProjects(supabase, { q: q || undefined, pageSize: 30 }),
      listServices(supabase, { q: q || undefined, pageSize: 30 }),
      listRequests(supabase, { q: q || undefined, pageSize: 30 }),
    ]);

    const items: SearchItem[] = [
      ...posts.items.map((item) => ({
        type: "帖子" as const,
        title: item.title,
        description: item.excerpt ?? "",
        href: `/community/${item.id}`,
        category: item.category?.name ?? "社区",
      })),
      ...tools.items.map((item) => ({
        type: "AI 工具" as const,
        title: item.name,
        description: item.description,
        href: `/tools/${item.slug}`,
        category: item.category?.name ?? "工具",
      })),
      ...products.items.map((item) => ({
        type: "AI 产品" as const,
        title: item.name,
        description: item.description,
        href: `/products/${item.slug}`,
        category: item.category,
      })),
      ...projects.items.map((item) => ({
        type: "创业项目" as const,
        title: item.title,
        description: item.description,
        href: `/projects/${item.id}`,
        category: item.industry,
      })),
      ...services.items.map((item) => ({
        type: "商业服务" as const,
        title: item.title,
        description: item.description,
        href: `/market/${item.id}`,
        category: item.category,
      })),
      ...requests.items.map((item) => ({
        type: "商业需求" as const,
        title: item.title,
        description: item.description,
        href: `/market/${item.id}`,
        category: item.category,
      })),
    ];

    return apiSuccess({ items, query: q });
  } catch (error) {
    return apiError("INTERNAL_ERROR", error instanceof Error ? error.message : "搜索失败", 500);
  }
}
