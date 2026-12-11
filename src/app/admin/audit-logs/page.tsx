import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ScrollText } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { ConfigRequired } from "@/components/community/config-required";
import { requireAdminPage } from "@/lib/admin-page";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { listAuditLogs } from "@/lib/data/admin";

export const metadata: Metadata = { title: "审计日志" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function pageHref(page: number): string {
  return page > 1 ? `/admin/audit-logs?page=${page}` : "/admin/audit-logs";
}

export default async function AdminAuditLogsPage({ searchParams }: Props) {
  const ctx = await requireAdminPage();
  if (!ctx) return <ConfigRequired title="审计日志" />;

  const raw = await searchParams;
  const page = Number((Array.isArray(raw.page) ? raw.page[0] : raw.page) ?? "1") || 1;

  const admin = getSupabaseAdminClient();
  const data = admin
    ? await listAuditLogs(admin, { page, pageSize: 20 }).catch(() => ({ items: [], total: 0, page, pageSize: 20, totalPages: 0 }))
    : { items: [], total: 0, page, pageSize: 20, totalPages: 0 };

  return (
    <AdminShell user={ctx.user}>
      <div>
        <h1 className="text-2xl font-bold text-ink-900">审计日志</h1>
        <p className="mt-1 text-sm text-ink-500">记录所有敏感操作（审核、用户变更、举报处理等），仅管理员可见。</p>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        {data.items.length > 0 ? (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs text-ink-500">
              <tr>
                <th className="px-4 py-3 font-medium">时间</th>
                <th className="px-4 py-3 font-medium">操作</th>
                <th className="px-4 py-3 font-medium">操作人</th>
                <th className="px-4 py-3 font-medium">详情</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((log) => (
                <tr key={log.id} className="border-b border-slate-100 last:border-0">
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-ink-500">{new Date(log.created_at).toLocaleString("zh-CN")}</td>
                  <td className="px-4 py-3"><span className="rounded-md bg-brand-50 px-2 py-1 text-[11px] font-medium text-brand-700">{log.action}</span></td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-ink-700">{log.actor_name ?? "系统"}</td>
                  <td className="px-4 py-3 text-xs text-ink-500">
                    {log.target_type ? <span className="mr-2">{log.target_type}{log.target_id ? ` · ${log.target_id.slice(0, 8)}` : ""}</span> : null}
                    {Object.keys(log.detail ?? {}).length > 0 ? <code className="rounded bg-slate-50 px-1 py-0.5 text-[10px]">{JSON.stringify(log.detail).slice(0, 120)}</code> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="py-16 text-center">
            <ScrollText className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm text-ink-400">暂无审计记录</p>
          </div>
        )}
      </div>

      {data.totalPages > 1 ? (
        <div className="mt-6 flex items-center justify-center gap-2">
          <Link href={pageHref(Math.max(1, page - 1))} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-ink-600 transition hover:border-brand-300"><ChevronLeft className="h-3.5 w-3.5" /> 上一页</Link>
          <span className="px-3 text-xs text-ink-500">第 {page} / {data.totalPages} 页</span>
          <Link href={pageHref(Math.min(data.totalPages, page + 1))} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-ink-600 transition hover:border-brand-300">下一页 <ChevronRight className="h-3.5 w-3.5" /></Link>
        </div>
      ) : null}
    </AdminShell>
  );
}
