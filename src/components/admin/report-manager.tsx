"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, Loader2, X } from "lucide-react";
import type { AdminReport, Paginated } from "@/types";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/toast-provider";

interface ReportManagerProps {
  initial: Paginated<AdminReport>;
  status: string;
}

const tabs = [
  { value: "pending", label: "待处理" },
  { value: "resolved", label: "已处理" },
  { value: "rejected", label: "已驳回" },
];
const reasonLabels: Record<string, string> = {
  spam: "垃圾广告", abuse: "恶意攻击", illegal: "违法违规", copyright: "版权问题", fraud: "欺诈", other: "其他",
};
const targetLabels: Record<string, string> = {
  post: "帖子", comment: "评论", tool: "工具", product: "产品", project: "项目", service: "服务", user: "用户",
};
const statusStyle: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700", resolved: "bg-emerald-50 text-emerald-700", rejected: "bg-slate-100 text-ink-500",
};

export function ReportManager({ initial, status }: ReportManagerProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [items, setItems] = useState(initial.items);
  const [busy, setBusy] = useState<string | null>(null);

  function go(statusValue: string, page: number) {
    const params = new URLSearchParams();
    if (statusValue !== "pending") params.set("status", statusValue);
    if (page !== 1) params.set("page", String(page));
    const query = params.toString();
    router.push(`/admin/reports${query ? `?${query}` : ""}`);
  }

  async function decide(report: AdminReport, next: "resolved" | "rejected") {
    setBusy(report.id);
    try {
      const response = await fetch(`/api/v1/admin/reports/${report.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "操作失败");
      toast(result.message);
      if (status === "pending") setItems((current) => current.filter((row) => row.id !== report.id));
      else setItems((current) => current.map((row) => row.id === report.id ? { ...row, status: next } : row));
    } catch (error) {
      toast(error instanceof Error ? error.message : "操作失败", "info");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-ink-900">举报处理</h1>
      <p className="mt-1 text-sm text-ink-500">处理用户提交的违规举报，所有操作记入审计日志。</p>

      <div className="mt-6 flex gap-2 border-b border-slate-200 pb-3">
        {tabs.map((tab) => (
          <button key={tab.value} type="button" onClick={() => go(tab.value, 1)} className={cn("rounded-lg px-3 py-2 text-xs font-semibold transition", status === tab.value ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-500 hover:bg-brand-50")}>{tab.label}</button>
        ))}
      </div>

      <div className="mt-5 space-y-3">
        {items.length > 0 ? items.map((report) => (
          <div key={report.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn("rounded-md px-2 py-0.5 text-[11px] font-semibold", statusStyle[report.status] ?? "bg-slate-100 text-ink-500")}>
                    {report.status === "pending" ? "待处理" : report.status === "resolved" ? "已处理" : "已驳回"}
                  </span>
                  <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">{reasonLabels[report.reason] ?? report.reason}</span>
                  <span className="text-xs text-ink-400">举报 {targetLabels[report.target_type] ?? report.target_type} · {report.reporter_name ?? "未知用户"} · {new Date(report.created_at).toLocaleString("zh-CN")}</span>
                </div>
                {report.detail ? <p className="mt-2 text-sm text-ink-700">{report.detail}</p> : <p className="mt-2 text-xs text-ink-400">举报人未填写补充说明</p>}
                <p className="mt-1 text-[11px] text-ink-400">目标 ID：{report.target_id}</p>
              </div>
              {report.status === "pending" ? (
                <div className="flex gap-2">
                  <button type="button" disabled={busy === report.id} onClick={() => decide(report, "resolved")} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"><Check className="h-3.5 w-3.5" /> 确认违规</button>
                  <button type="button" disabled={busy === report.id} onClick={() => decide(report, "rejected")} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-ink-600 transition hover:border-brand-300 disabled:opacity-50"><X className="h-3.5 w-3.5" /> 驳回举报</button>
                  {busy === report.id ? <Loader2 className="h-4 w-4 animate-spin text-brand-600" /> : null}
                </div>
              ) : null}
            </div>
          </div>
        )) : (
          <div className="rounded-2xl border border-dashed border-slate-300 py-16 text-center">
            <Check className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-ink-700">该状态下暂无举报</p>
          </div>
        )}
      </div>

      {initial.totalPages > 1 ? (
        <div className="mt-6 flex items-center justify-center gap-2">
          <button type="button" disabled={initial.page <= 1} onClick={() => go(status, initial.page - 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-ink-600 transition hover:border-brand-300 disabled:opacity-40"><ChevronLeft className="h-3.5 w-3.5" /> 上一页</button>
          <span className="px-3 text-xs text-ink-500">第 {initial.page} / {initial.totalPages} 页</span>
          <button type="button" disabled={initial.page >= initial.totalPages} onClick={() => go(status, initial.page + 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-ink-600 transition hover:border-brand-300 disabled:opacity-40">下一页 <ChevronRight className="h-3.5 w-3.5" /></button>
        </div>
      ) : null}
    </div>
  );
}
