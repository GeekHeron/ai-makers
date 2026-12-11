import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ConfigNotice } from "@/components/dashboard/config-notice";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ApplicationManager } from "@/components/dashboard/application-manager";
import { getCurrentSession } from "@/lib/auth/session";
import { listMyApplications } from "@/lib/data/projects";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "合作申请" };
export const dynamic = "force-dynamic";

export default async function ApplicationsPage() {
  if (!isSupabaseConfigured()) return <ConfigNotice />;
  const session = await getCurrentSession();
  if (!session) redirect("/login?next=%2Fdashboard%2Fapplications");
  if (!session.profile) return <ConfigNotice />;

  const supabase = await getSupabaseServerClient();
  if (!supabase) return <ConfigNotice />;

  const [received, sent] = await Promise.all([
    listMyApplications(supabase, session.user.id, "received"),
    listMyApplications(supabase, session.user.id, "sent"),
  ]);

  return (
    <DashboardShell
      user={{
        displayName: session.profile.display_name,
        username: session.profile.username,
        avatarUrl: session.profile.avatar_url,
        role: session.profile.role,
        email: session.user.email ?? null,
      }}
    >
      <div>
        <h1 className="text-2xl font-bold text-ink-900">合作申请</h1>
        <p className="mt-1 text-sm text-ink-500">处理他人对你项目的合作申请，或查看你发出的申请状态。</p>
      </div>
      <ApplicationManager received={received} sent={sent} />
    </DashboardShell>
  );
}
