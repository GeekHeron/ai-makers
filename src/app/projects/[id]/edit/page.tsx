import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ProjectEditor } from "@/components/projects/project-editor";
import { ConfigRequired } from "@/components/community/config-required";
import { getCurrentSession, isPrivileged } from "@/lib/auth/session";
import { demoIndustries } from "@/lib/data/demo-market";
import { getProjectById, listProjectFacets } from "@/lib/data/projects";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "编辑创业项目" };

type Props = { params: Promise<{ id: string }> };

export default async function EditProjectPage({ params }: Props) {
  const configured = isSupabaseConfigured();
  if (!configured) return <ConfigRequired title="编辑创业项目" />;

  const session = await getCurrentSession();
  if (!session) {
    const { id } = await params;
    redirect(`/login?next=${encodeURIComponent(`/projects/${id}/edit`)}`);
  }

  const { id } = await params;
  const supabase = await getSupabaseServerClient();
  if (!supabase) return <ConfigRequired title="编辑创业项目" />;

  const project = await getProjectById(supabase, id, session.user.id);
  if (!project) notFound();
  if (!project.is_owner && !isPrivileged(session.profile)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-ink-900">无权编辑</h1>
        <p className="mt-3 text-sm text-ink-500">只有项目负责人可以编辑该项目。</p>
      </div>
    );
  }

  let industries = demoIndustries;
  try {
    const facets = await listProjectFacets(supabase);
    if (facets.industries.length > 0) industries = facets.industries;
  } catch {
    // 使用默认行业兜底
  }

  return <ProjectEditor initial={project} industries={industries} />;
}
