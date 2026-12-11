import type { Metadata } from "next";
import Link from "next/link";
import { Bot, CheckCircle2, FileClock, Flag, UsersRound } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { ConfigRequired } from "@/components/community/config-required";
import { requireAdminPage } from "@/lib/admin-page";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { getAdminOverview } from "@/lib/data/admin";
import { CONTENT_KINDS } from "@/lib/data/admin";
import type { ContentKind } from "@/types";

export const metadata: Metadata = { title: "管理后台" , robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const kindLabels: Record<ContentKind, string> = {
  post: "帖子", tool: "工具", product: "产品", project: "项目", service: "服务", request: "需求",
};
const kindHref: Record<ContentKind, string> = {
  post: "/admin/posts", tool: "/admin/tools", product: "/admin/products",
  project: "/admin/projects", service: "/admin/services", request: "/admin/requests",
};

export default async function AdminOverviewPage() {
  const ctx = await requireAdminPage();
  if (!ctx) return <ConfigRequired title="管理后台" description="管理后台需要 Supabase 配置。请配置环境变量并以管理员账号登录后访问。" />;

  const admin = getSupabaseAdminClient();
  const overview = admin
    ? await getAdminOverview(admin).catch(() => null)
    : null;

  const cards = [
    { label: "注册用户", value: overview?.users ?? "—", icon: UsersRound, tint: "bg-blue-50 text-blue-600" },
    { label: "待审核内容", value: overview?.pendingContent ?? "—", icon: FileClock, tint: "bg-amber-50 text-amber-600", href: "/admin/posts" },
    { label: "待处理举报", value: overview?.pendingReports ?? "—", icon: Flag, tint: "bg-rose-50 text-rose-600", href: "/admin/reports" },
    { label: "已发布内容", value: overview?.approvedContent ?? "—", icon: CheckCircle2, tint: "bg-emerald-50 text-emerald-600" },
    { label: "AI 对话会话", value: overview?.aiConversations ?? "—", icon: Bot, tint: "bg-indigo-50 text-indigo-600" },
  ];

  return (
    <AdminShell user={ctx.user}>
      <div>
        <h1 className="text-2xl font-bold text-ink-900">后台概览</h1>
        <p className="mt-1 text-sm text-ink-500">社区内容、用户与系统运行的整体状况。</p>
      </div>

      {!admin || !overview ? (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
          未配置 SUPABASE_SERVICE_ROLE_KEY 或查询失败，统计数据暂不可用。所有管理操作均需服务端密钥。
        </div>
      ) : null}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const inner = (
            <>
              <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${card.tint}`}><card.icon className="h-5 w-5" /></span>
              <p className="mt-4 text-2xl font-bold text-ink-900">{card.value}</p>
              <p className="mt-1 text-xs text-ink-400">{card.label}</p>
            </>
          );
          return card.href ? (
            <Link key={card.label} href={card.href} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:border-brand-300">{inner}</Link>
          ) : (
            <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">{inner}</div>
          );
        })}
      </div>

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <h2 className="text-lg font-bold text-ink-900">内容审核队列</h2>
        <p className="mt-1 text-xs text-ink-400">点击进入对应模块处理待审核内容。</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CONTENT_KINDS.map((kind) => (
            <Link key={kind} href={kindHref[kind]} className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 transition hover:border-brand-300 hover:bg-brand-50/40">
              <span className="text-sm font-medium text-ink-700">{kindLabels[kind]}</span>
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">{overview?.pendingContentByKind[kind] ?? "—"} 待审</span>
            </Link>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
