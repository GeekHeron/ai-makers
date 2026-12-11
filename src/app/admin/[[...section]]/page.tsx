import type { Metadata } from "next";
import Link from "next/link";
import { AdminShell } from "@/components/admin/admin-shell";
import { ConfigRequired } from "@/components/community/config-required";
import { requireAdminPage } from "@/lib/admin-page";

const labels: Record<string, string> = {
  ai: "AI 系统管理",
  analytics: "数据统计",
  settings: "系统配置",
};

export async function generateMetadata({ params }: { params: Promise<{ section?: string[] }> }): Promise<Metadata> {
  const { section } = await params;
  const key = section?.[0] ?? "";
  return { title: labels[key] ? `${labels[key]} · 管理后台` : "管理后台" };
}

export default async function AdminFallbackPage({ params }: { params: Promise<{ section?: string[] }> }) {
  const ctx = await requireAdminPage();
  if (!ctx) return <ConfigRequired title="管理后台" description="管理后台需要 Supabase 配置。请配置环境变量并以管理员账号登录后访问。" />;

  const { section } = await params;
  const key = section?.[0] ?? "";
  const title = labels[key] ?? "管理后台模块";

  return (
    <AdminShell user={ctx.user}>
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-card">
        <h1 className="text-2xl font-bold text-ink-900">{title}</h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-ink-500">
          该模块尚未开放。当前后台已提供内容审核、用户管理、举报处理与审计日志，其他能力将在后续版本迭代。
        </p>
        <Link href="/admin" className="mt-6 inline-block rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
          返回后台概览
        </Link>
      </div>
    </AdminShell>
  );
}
