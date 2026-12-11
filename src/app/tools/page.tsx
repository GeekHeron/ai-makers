import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { ToolExplorer } from "@/components/tools/tool-explorer";
import { getCurrentSession } from "@/lib/auth/session";
import { demoToolCategories, filterDemoTools } from "@/lib/data/demo-catalog";
import { listToolCategories, listToolTags, listTools } from "@/lib/data/tools";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { toolQuerySchema, type ToolQueryInput } from "@/lib/validations/tool";
import type { AiToolDetail, Paginated, ToolCategoryRef } from "@/types";

export const metadata: Metadata = pageMetadata({
  title: "AI 工具大全 - 发现与筛选优质 AI 工具",
  description: "搜索、分类、标签与价格筛选，查看真实评分与用户评价，找到适合你的 AI 工具。",
  path: "/tools",
  keywords: ["AI 工具大全", "AI 工具推荐", "AI 工具导航"],
});


type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ToolsPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const normalized: Record<string, string> = {};
  Object.entries(raw).forEach(([key, value]) => {
    const item = Array.isArray(value) ? value[0] : value;
    if (item) normalized[key] = item;
  });
  const parsed = toolQuerySchema.safeParse(normalized);
  const filters = (parsed.success ? parsed.data : {}) as Partial<ToolQueryInput>;

  const configured = isSupabaseConfigured();
  const session = configured ? await getCurrentSession() : null;

  let initial: Paginated<AiToolDetail> = filterDemoTools(filters);
  let categories: ToolCategoryRef[] = demoToolCategories;
  let availableTags: string[] = [];

  if (configured) {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      try {
        const { editor_pick, ...restFilters } = filters;
        initial = await listTools(supabase, {
          ...restFilters,
          editorPick: editor_pick,
          viewerId: session?.user.id ?? null,
        });
        const dbCategories = await listToolCategories(supabase);
        if (dbCategories.length > 0) categories = dbCategories;
        availableTags = await listToolTags(supabase);
      } catch (error) {
        console.error("[tools] list failed", error);
      }
    }
  }

  return (
    <ToolExplorer
      initial={initial}
      categories={categories}
      filters={filters}
      availableTags={availableTags}
      configured={configured}
    />
  );
}
