import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Bell, Bookmark, FileText, FolderKanban, Package, PackagePlus, Sparkles, UserRound } from "lucide-react";
import { ConfigNotice } from "@/components/dashboard/config-notice";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getCurrentSession } from "@/lib/auth/session";
import { getUserStats } from "@/lib/data/user-stats";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "个人中心", description: "管理你的 GEEKFORGE 账号、内容与商业机会。" , robots: { index: false, follow: false } };

export default async function DashboardPage() {
  if (!isSupabaseConfigured()) return <ConfigNotice />;

  const session = await getCurrentSession();
  if (!session) redirect("/login?next=%2Fdashboard");

  const supabase = await getSupabaseServerClient();
  if (!supabase || !session.profile) return <ConfigNotice />;

  const stats = await getUserStats(supabase, session.user.id);
  const { data: recentPosts } = await supabase
    .from("posts")
    .select("id, title, status, created_at")
    .eq("author_id", session.user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  const profile = session.profile;
  const statCards = [
    { label: "我的帖子", value: stats.posts, icon: FileText, href: "/dashboard/posts" },
    { label: "我的产品", value: stats.products, icon: Package, href: "/dashboard/products" },
    { label: "我的项目", value: stats.projects, icon: FolderKanban, href: "/dashboard/projects" },
    { label: "我的收藏", value: stats.favorites, icon: Bookmark, href: "/dashboard/favorites" },
    { label: "未读通知", value: stats.notifications, icon: Bell, href: "/dashboard/notifications" },
    { label: "关注者", value: stats.followers, icon: UserRound, href: `/u/${profile.username}` },
  ];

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
      <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-brand-600 to-indigo-700 p-6 text-white shadow-card sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/70">Creator Dashboard</p>
        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">你好，{profile.display_name}</h1>
        <p className="mt-2 max-w-xl text-sm leading-7 text-white/80">
          {profile.bio || "完善你的个人资料，让更多创客认识你，并开始发布内容与项目。"}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/dashboard/profile" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-50">
            <UserRound className="h-4 w-4" /> 完善资料
          </Link>
          <Link href="/community/create" className="inline-flex items-center gap-2 rounded-xl border border-white/40 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10">
            <Sparkles className="h-4 w-4" /> 发布第一篇帖子
          </Link>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((card) => (
          <Link key={card.label} href={card.href} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <card.icon className="h-5 w-5" />
              </span>
              <ArrowRight className="h-4 w-4 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
            </div>
            <p className="mt-4 text-2xl font-bold text-ink-900">{card.value}</p>
            <p className="mt-1 text-xs text-ink-500">{card.label}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-ink-900">最近发布的帖子</h2>
            <Link href="/dashboard/posts" className="text-xs font-semibold text-brand-600 hover:text-brand-700">全部 →</Link>
          </div>
          {recentPosts?.length ? (
            <ul className="mt-4 space-y-3">
              {recentPosts.map((post) => (
                <li key={post.id}>
                  <Link href={`/community/${post.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-3 py-2.5 transition hover:border-brand-200 hover:bg-brand-50/40">
                    <span className="truncate text-sm text-ink-700">{post.title}</span>
                    <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-ink-500">{post.status}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-slate-200 py-10 text-center">
              <FileText className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-3 text-sm text-ink-500">还没有发布帖子</p>
              <Link href="/community/create" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600"><PackagePlus className="h-3.5 w-3.5" /> 去发布</Link>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <h2 className="text-base font-bold text-ink-900">账号信息</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-ink-400">邮箱</dt><dd className="truncate font-medium text-ink-700">{session.user.email}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink-400">用户名</dt><dd className="font-medium text-ink-700">@{profile.username}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink-400">认证状态</dt><dd className="font-medium text-ink-700">{profile.is_verified ? "已认证" : "未认证"}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink-400">加入时间</dt><dd className="font-medium text-ink-700">{new Date(profile.created_at).toLocaleDateString("zh-CN")}</dd></div>
          </dl>
          <Link href="/dashboard/settings" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700">账号设置 <ArrowRight className="h-4 w-4" /></Link>
        </section>
      </div>
    </DashboardShell>
  );
}
