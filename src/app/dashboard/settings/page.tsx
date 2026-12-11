import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ConfigNotice } from "@/components/dashboard/config-notice";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { SettingsForm } from "@/components/dashboard/settings-form";
import { getCurrentSession } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "账号设置" };

export default async function SettingsPage() {
  if (!isSupabaseConfigured()) return <ConfigNotice />;
  const session = await getCurrentSession();
  if (!session) redirect("/login?next=%2Fdashboard%2Fsettings");
  if (!session.profile) return <ConfigNotice />;

  const profile = session.profile;
  return (
    <DashboardShell
      user={{
        displayName: profile.display_name,
        username: profile.username,
        avatarUrl: profile.avatar_url,
        role: profile.role,
        email: session.user.email ?? null,
      }}
    >
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-ink-900">账号设置</h1>
        <p className="mt-1 text-sm text-ink-500">管理密码与登录会话，敏感操作均在服务端鉴权。</p>
      </div>
      <SettingsForm profile={profile} email={session.user.email ?? null} />
    </DashboardShell>
  );
}
