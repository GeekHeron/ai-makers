"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, Clock, ExternalLink, Loader2, X } from "lucide-react";
import type { AdminContentItem, ContentKind, Paginated } from "@/types";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/toast-provider";

interface ContentReviewPanelProps {
  kind: ContentKind;
  title: string;
  initial: Paginated<AdminContentItem>;
  status: string;
}

const statusTabs = [
  { value: "pending", label: "待审核" },
  { value: "approved", label: "已通过" },
  { value: "rejected", label: "未通过" },
  { value: "suspended", label: "已下架" },
];

const statusStyle: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  approved: "bg-emerald-50 text-emerald-700",
  rejected: "bg-slate-100 text-ink-500",
  suspended: "bg-rose-50 text-rose-700",
};
const statusText: Record<string, string> = {
  pending: "待审核", approved: "已通过", rejected: "未通过", suspended: "已下架",
};

export function ContentReviewPanel({ kind, title, initial, status }: ContentReviewPanelProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [items, setItems] = useState(initial.items);
  const [deciding, setDeciding] = useState<string | null>(null);

  function switchStatus(next: string) {
    router.push(`/admin/${kindMapToPath(kind)}?status=${next}`);
  }

  function goPage(page: number) {
    const params = new URLSearchParams();
    if (status !== "pending") params.set("status", status);
    if (page !== 1) params.set("page", String(page));
    const query = params.toString();
    router.push(`/admin/${kindMapToPath(kind)}${query ? `?${query}` : ""}`);
  }

  async function decide(item: AdminContentItem, next: "approved" | "rejected" | "suspended") {
    setDeciding(item.id);
    try {
      const response = await fetch(`/api/v1/admin/content/${kind}/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "操作失败");
      toast(result.message);
      if (status === "pending") {
        setItems((current) => current.filter((row) => row.id !== item.id));
      } else {
        setItems((current) => current.map((row) => row.id === item.id ? { ...row, status: next } : row));
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : "操作失败", "info");
    } finally {
      setDeciding(null);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-ink-900">{title}</h1>
      <p className="mt-1 text-sm text-ink-500">审核社区提交的内容，通过后将对公众可见，并通知作者结果。</p>

      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {statusTabs.map((tab) => (
          <button key={tab.value} type="button" onClick={() => switchStatus(tab.value)} className={cn("rounded-lg px-3 py-2 text-xs font-semibold transition", status === tab.value ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-500 hover:bg-brand-50")}>
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-3">
        {items.length > 0 ? items.map((item) => (
          <div key={item.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn("rounded-md px-2 py-0.5 text-[11px] font-semibold", statusStyle[item.status] ?? "bg-slate-100 text-ink-500")}>{statusText[item.status] ?? item.status}</span>
                  <span className="text-xs text-ink-400">{item.authorName} · {new Date(item.createdAt).toLocaleString("zh-CN")}</span>
                </div>
                <h2 className="mt-2 text-sm font-bold text-ink-900">{item.title}</h2>
                {item.summary ? <p className="mt-1 line-clamp-2 text-xs leading-5 text-ink-500">{item.summary}</p> : null}
                <Link href={item.href} target="_blank" className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline">查看详情 <ExternalLink className="h-3 w-3" /></Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {item.status !== "approved" ? (
                  <button type="button" disabled={deciding === item.id} onClick={() => decide(item, "approved")} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"><Check className="h-3.5 w-3.5" /> 通过</button>
                ) : null}
                {item.status !== "rejected" ? (
                  <button type="button" disabled={deciding === item.id} onClick={() => decide(item, "rejected")} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-ink-600 transition hover:border-rose-300 hover:text-rose-600 disabled:opacity-50"><X className="h-3.5 w-3.5" /> 拒绝</button>
                ) : null}
                {item.status === "approved" ? (
                  <button type="button" disabled={deciding === item.id} onClick={() => decide(item, "suspended")} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-ink-600 transition hover:border-amber-300 hover:text-amber-600 disabled:opacity-50"><Clock className="h-3.5 w-3.5" /> 下架</button>
                ) : null}
                {deciding === item.id ? <Loader2 className="h-4 w-4 animate-spin text-brand-600" /> : null}
              </div>
            </div>
          </div>
        )) : (
          <div className="rounded-2xl border border-dashed border-slate-300 py-16 text-center">
            <Check className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-ink-700">该状态下暂无内容</p>
          </div>
        )}
      </div>

      {initial.totalPages > 1 ? (
        <div className="mt-6 flex items-center justify-center gap-2">
          <button type="button" disabled={initial.page <= 1} onClick={() => goPage(initial.page - 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-ink-600 transition hover:border-brand-300 disabled:opacity-40"><ChevronLeft className="h-3.5 w-3.5" /> 上一页</button>
          <span className="px-3 text-xs text-ink-500">第 {initial.page} / {initial.totalPages} 页</span>
          <button type="button" disabled={initial.page >= initial.totalPages} onClick={() => goPage(initial.page + 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-ink-600 transition hover:border-brand-300 disabled:opacity-40">下一页 <ChevronRight className="h-3.5 w-3.5" /></button>
        </div>
      ) : null}
    </div>
  );
}

function kindMapToPath(kind: ContentKind): string {
  const map: Record<ContentKind, string> = {
    post: "posts", tool: "tools", product: "products", project: "projects", service: "services", request: "requests",
  };
  return map[kind];
}
