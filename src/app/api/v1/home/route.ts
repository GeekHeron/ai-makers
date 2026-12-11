import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { getSupabaseAdminClient, getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { listPosts } from "@/lib/data/posts";
import { listTools } from "@/lib/data/tools";
import { listProducts } from "@/lib/data/products";
import { listProjects } from "@/lib/data/projects";
import { listServices, listRequests } from "@/lib/data/market";

export const dynamic = "force-dynamic";

/** 首页公开数据：全部来自数据库，不再使用本地示例数据。 */
export async function GET() {
  if (!isSupabaseConfigured()) {
    return apiError("SERVICE_NOT_CONFIGURED", "尚未配置 Supabase", 503);
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return apiError(ERROR_CODES.INTERNAL_ERROR, "无法建立数据库连接", 500);

  try {
    const [postsLatest, postsHot, tools, products, projects, services, requests] = await Promise.all([
      listPosts(supabase, { pageSize: 6, sort: "latest" }),
      listPosts(supabase, { pageSize: 6, sort: "hot" }),
      listTools(supabase, { pageSize: 8 }),
      listProducts(supabase, { pageSize: 8 }),
      listProjects(supabase, { pageSize: 6 }),
      listServices(supabase, { pageSize: 4 }),
      listRequests(supabase, { pageSize: 4 }),
    ]);

    const admin = getSupabaseAdminClient();
    let users = 0;
    if (admin) {
      const { count } = await admin.from("profiles").select("id", { count: "exact", head: true });
      users = count ?? 0;
    }

    return apiSuccess({
      stats: {
        posts: postsLatest.total,
        tools: tools.total,
        products: products.total,
        projects: projects.total,
        users,
        opportunities: services.total + requests.total + projects.total,
      },
      posts: { latest: postsLatest.items, hot: postsHot.items },
      tools: tools.items,
      products: products.items,
      projects: projects.items,
      market: [
        ...requests.items.map((item) => ({ ...item, kind: "request" as const })),
        ...services.items.map((item) => ({ ...item, kind: "service" as const })),
      ],
      categories: {
        tools: Array.from(new Set(tools.items.map((item) => item.category?.name).filter((name): name is string => Boolean(name)))).sort(),
        projects: Array.from(new Set(projects.items.map((item) => item.industry).filter(Boolean))).sort(),
        market: Array.from(new Set([...requests.items, ...services.items].map((item) => item.category).filter(Boolean))).sort(),
      },
    });
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "首页数据加载失败", 500);
  }
}
