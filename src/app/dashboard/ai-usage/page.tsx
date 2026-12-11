import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Bot, Coins, MessageSquare, MessagesSquare, Sparkles, XCircle } from "lucide-react";
import { ConfigNotice } from "@/components/dashboard/config-notice";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getCurrentSession } from "@/lib/auth/session";
import { getUsageSummary } from "@/lib/data/ai";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "AI 用量" };
export const dynamic = "force-dynamic";

export default async function AiUsagePage() {
  if (!isSupabaseConfigured()) return <ConfigNotice />;
  const session = await getCurrentSession();
  if (!session) redirect("/login?next=%2Fdashboard%2Fai-usage");
  if (!session.profile) return <ConfigNotice />;

  const supabase = await getSupabaseServerClient();
  if (!supabase) return <ConfigNotice />;

  const summary = await getUsageSummary(supabase, session.user.id).catch(() => ({
    conversations: 0, messages: 0, totalTokens: 0, totalCalls: 0, failedCalls: 0,
  }));

  const cards = [
    { label: "对话会话", value: summary.conversations, icon: MessagesSquare, tint: "bg-blue-50 text-blue-600" },
    { label: "消息总数", value: summary.messages, icon: MessageSquare, tint: "bg-indigo-50 text-indigo-600" },
    { label: "累计 Token", value: summary.totalTokens.toLocaleString("zh-CN"), icon: Coins, tint: "bg-amber-50 text-amber-600" },
    { label: "调用次数", value: summary.totalCalls, icon: Bot, tint: "bg-emerald-50 text-emerald-600" },
    { label: "失败次数", value: summary.failedCalls, icon: XCircle, tint: "bg-rose-50 text-rose-600" },
  ];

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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">AI 用量</h1>
          <p className="mt-1 text-sm text-ink-500">查看你在 AI 助手中的对话与模型调用统计。</p>
        </div>
        <Link href="/assistant" className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
          <Sparkles className="h-4 w-4" /> 开始对话
        </Link>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${card.tint}`}><card.icon className="h-5 w-5" /></span>
            <p className="mt-4 text-2xl font-bold text-ink-900">{card.value}</p>
            <p className="mt-1 text-xs text-ink-400">{card.label}</p>
          </div>
        ))}
      </div>

      <p className="mt-6 text-xs leading-5 text-ink-400">用量数据由服务端在每次模型调用后写入，仅你本人可见。Token 统计取决于上游模型接口是否返回用量信息。</p>
    </DashboardShell>
  );
}
