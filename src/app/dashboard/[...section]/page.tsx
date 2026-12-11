import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ComingSoon } from "@/components/modules/coming-soon";
import { ConfigNotice } from "@/components/dashboard/config-notice";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getCurrentSession } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/server";

const labels: Record<string, string> = {
  posts: "我的帖子",
  products: "我的产品",
  projects: "我的项目",
  applications: "合作申请",
  favorites: "我的收藏",
  "ai-usage": "AI 用量",
  notifications: "通知中心",
};

export async function generateMetadata({ params }: { params: Promise<{ section: string[] }> }): Promise<Metadata> {
  const { section } = await params;
  return { title: labels[section[0] ?? ""] ?? "个人中心" };
}

export default async function DashboardSectionPage({ params }: { params: Promise<{ section: string[] }> }) {
  const { section } = await params;
  const key = section[0] ?? "";
  const title = labels[key] ?? "个人中心模块";

  const content = (
    <ComingSoon
      title={title}
      description={`${title}将在对应 MVP 阶段接入 Supabase 真实数据与服务端权限校验。`}
      phase="第四至八阶段"
      backHref="/dashboard"
      backLabel="个人中心"
      features={["基于登录用户的数据隔离", "分页、搜索与排序", "失败与空状态处理", "服务端审计与权限校验"]}
    />
  );

  if (!isSupabaseConfigured()) return <ConfigNotice />;
  const session = await getCurrentSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(`/dashboard/${section.join("/")}`)}`);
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
      {content}
    </DashboardShell>
  );
}
