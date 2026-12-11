import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProjectEditor } from "@/components/projects/project-editor";
import { ConfigRequired } from "@/components/community/config-required";
import { getCurrentSession } from "@/lib/auth/session";
import { demoIndustries } from "@/lib/data/demo-market";
import { listProjectFacets } from "@/lib/data/projects";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "发布创业项目" };

export default async function CreateProjectPage() {
  const configured = isSupabaseConfigured();
  if (!configured) {
    return <ConfigRequired title="发布创业项目" description="发布项目需要数据库写入。当前尚未配置 Supabase，请复制 .env.example 为 .env.local 填入配置，并执行数据库 Migration 后重试。" />;
  }

  const session = await getCurrentSession();
  if (!session) redirect("/login?next=/projects/create");

  const supabase = await getSupabaseServerClient();
  let industries = demoIndustries;
  if (supabase) {
    try {
      const facets = await listProjectFacets(supabase);
      if (facets.industries.length > 0) industries = facets.industries;
    } catch {
      // 使用默认行业兜底
    }
  }

  return <ProjectEditor industries={industries} />;
}
