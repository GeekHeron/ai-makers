import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectDetailView } from "@/components/projects/project-detail-view";
import { getCurrentSession, isPrivileged } from "@/lib/auth/session";
import { demoProjects } from "@/lib/data/demo-market";
import { getProjectById, listProjectApplications } from "@/lib/data/projects";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { ProjectApplication, ProjectDetail } from "@/types";
import { breadcrumbJsonLd, pageMetadata, projectJsonLd } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  let project: ProjectDetail | null = null;
  if (isSupabaseConfigured()) {
    const supabase = await getSupabaseServerClient();
    if (supabase && /^[0-9a-f-]{36}$/i.test(id)) {
      try {
        project = await getProjectById(supabase, id);
      } catch {
        // 回退到示例数据
      }
    }
  }
  if (!project) project = demoProjects.find((item) => item.id === id) ?? null;

  return pageMetadata({
    title: project ? `${project.title} - AI 创业项目合作` : "AI 创业项目详情",
    description: project
      ? `${project.description.slice(0, 140)}。在 GEEKFORGE 查看项目阶段、所需人才与合作方式。`
      : "在 GEEKFORGE 发现真实 AI 创业项目，寻找合伙人与开发合作机会。",
    path: `/projects/${id}`,
    keywords: [project?.title ?? "AI 创业项目", "AI 创业项目", "AI 开发合作", "寻找合伙人", "独立开发者"],
  });
}

export default async function ProjectDetailPage({ params }: Props) {
  const { id } = await params;
  const configured = isSupabaseConfigured();
  const session = configured ? await getCurrentSession() : null;

  let project: ProjectDetail | null = null;
  let applications: ProjectApplication[] = [];

  if (configured) {
    const supabase = await getSupabaseServerClient();
    if (supabase && /^[0-9a-f-]{36}$/i.test(id)) {
      try {
        project = await getProjectById(supabase, id, session?.user.id ?? null);
        if (project && (project.is_owner || isPrivileged(session?.profile ?? null))) {
          applications = await listProjectApplications(supabase, id);
        }
      } catch (error) {
        console.error("[project] detail failed", error);
      }
    }
  }

  if (!project) {
    project = demoProjects.find((item) => item.id === id) ?? null;
  }
  if (!project) notFound();

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: projectJsonLd({ title: project.title, description: project.description, path: `/projects/${id}` }) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd([{ name: "创业项目合作", path: "/projects" }, { name: project.title, path: `/projects/${id}` }]) }} />
      <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ name: "创业项目合作", href: "/projects" }, { name: project.title }]} />
      </div>
      <ProjectDetailView
        project={project}
      applications={applications}
      configured={configured}
        isLoggedIn={Boolean(session)}
      />
    </>
  );
}
