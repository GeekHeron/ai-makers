import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { ProjectExplorer } from "@/components/projects/project-explorer";
import { getCurrentSession } from "@/lib/auth/session";
import {
  demoIndustries,
  filterDemoProjects,
} from "@/lib/data/demo-market";
import { listProjectFacets, listProjects } from "@/lib/data/projects";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { projectQuerySchema } from "@/lib/validations/project";
import type { Paginated, ProjectDetail } from "@/types";

export const metadata: Metadata = pageMetadata({
  title: "AI 创业项目合作 - 寻找合伙人与开发合作",
  description: "浏览真实 AI 创业项目，按阶段、行业与合作方式筛选，申请加入项目。",
  path: "/projects",
  keywords: ["AI 创业项目", "AI 开发合作", "寻找合伙人"],
});


type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ProjectsPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const normalized: Record<string, string> = {};
  Object.entries(raw).forEach(([key, value]) => {
    const item = Array.isArray(value) ? value[0] : value;
    if (item) normalized[key] = item;
  });
  const parsed = projectQuerySchema.safeParse(normalized);
  const filters = parsed.success ? parsed.data : {};

  const configured = isSupabaseConfigured();
  const session = configured ? await getCurrentSession() : null;

  let initial: Paginated<ProjectDetail> = filterDemoProjects(filters);
  let industries = demoIndustries;

  if (configured) {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      try {
        initial = await listProjects(supabase, { ...filters, viewerId: session?.user.id ?? null });
        const facets = await listProjectFacets(supabase);
        if (facets.industries.length > 0) industries = facets.industries;
      } catch (error) {
        console.error("[projects] list failed", error);
      }
    }
  }

  return (
    <ProjectExplorer
      initial={initial}
      industries={industries}
      filters={filters}
      configured={configured}
      isLoggedIn={Boolean(session)}
    />
  );
}
