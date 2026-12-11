import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ConfigNotice } from "@/components/dashboard/config-notice";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { getCurrentSession } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "个人资料" };

export default async function ProfilePage() {
  if (!isSupabaseConfigured()) return <ConfigNotice />;
  const session = await getCurrentSession();
  if (!session) redirect("/login?next=%2Fdashboard%2Fprofile");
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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">个人资料</h1>
          <p className="mt-1 text-sm text-ink-500">你的资料会同步展示在社区与公开主页。</p>
        </div>
        <Link href={`/u/${profile.username}`} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700">
          查看公开主页 <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
      <ProfileForm profile={profile} />
    </DashboardShell>
  );
}
