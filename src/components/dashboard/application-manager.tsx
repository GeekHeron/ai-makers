"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import type { ProjectApplication } from "@/types";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/toast-provider";

interface ApplicationManagerProps {
  received: ProjectApplication[];
  sent: ProjectApplication[];
}

const statusLabel: Record<string, string> = {
  pending: "待处理",
  accepted: "已接受",
  rejected: "已拒绝",
};

export function ApplicationManager({ received: initialReceived, sent }: ApplicationManagerProps) {
  const { toast } = useToast();
  const [received, setReceived] = useState(initialReceived);
  const [deciding, setDeciding] = useState<string | null>(null);

  async function decide(application: ProjectApplication, status: "accepted" | "rejected") {
    setDeciding(application.id);
    try {
      const response = await fetch(`/api/v1/projects/${application.project_id}/applications/${application.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "操作失败");
      setReceived((current) => current.map((item) => item.id === application.id ? { ...item, status } : item));
      toast(result.message);
    } catch (error) {
      toast(error instanceof Error ? error.message : "操作失败", "info");
    } finally {
      setDeciding(null);
    }
  }

  function StatusBadge({ status }: { status: string }) {
    return (
      <span className={cn("rounded-md px-2 py-1 text-[11px] font-semibold", status === "accepted" ? "bg-emerald-50 text-emerald-700" : status === "rejected" ? "bg-slate-100 text-ink-500" : "bg-amber-50 text-amber-700")}>
        {statusLabel[status] ?? status}
      </span>
    );
  }

  return (
    <div className="mt-6 space-y-10">
      <section>
        <h2 className="text-lg font-bold text-ink-900">收到的申请 <span className="ml-1 text-sm font-normal text-ink-400">{received.length}</span></h2>
        {received.length > 0 ? (
          <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
            {received.map((application) => (
              <div key={application.id} className="border-b border-slate-100 px-5 py-4 last:border-0">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink-800">
                      来自 {application.applicant?.display_name ?? "匿名创客"} · 申请项目「{application.project?.title ?? "未知项目"}」
                    </p>
                    <p className="mt-1 whitespace-pre-line text-xs leading-5 text-ink-500">{application.message}</p>
                    <p className="mt-1 text-[11px] text-ink-400">{new Date(application.created_at).toLocaleString("zh-CN")}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={application.status} />
                    {application.status === "pending" ? (
                      <>
                        <button type="button" disabled={deciding === application.id} onClick={() => decide(application, "accepted")} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"><Check className="h-3.5 w-3.5" /> 接受</button>
                        <button type="button" disabled={deciding === application.id} onClick={() => decide(application, "rejected")} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-ink-600 transition hover:border-rose-300 hover:text-rose-600 disabled:opacity-50"><X className="h-3.5 w-3.5" /> 拒绝</button>
                      </>
                    ) : null}
                  </div>
                </div>
                <Link href={`/projects/${application.project_id}`} className="mt-2 inline-block text-xs font-semibold text-brand-600">查看项目 →</Link>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-2xl border border-dashed border-slate-300 py-10 text-center text-sm text-ink-400">还没有收到合作申请。</p>
        )}
      </section>

      <section>
        <h2 className="text-lg font-bold text-ink-900">我发出的申请 <span className="ml-1 text-sm font-normal text-ink-400">{sent.length}</span></h2>
        {sent.length > 0 ? (
          <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
            {sent.map((application) => (
              <div key={application.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 last:border-0">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink-800">申请项目「{application.project?.title ?? "未知项目"}」</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-ink-500">{application.message}</p>
                </div>
                <StatusBadge status={application.status} />
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-2xl border border-dashed border-slate-300 py-10 text-center text-sm text-ink-400">还没有发出合作申请。</p>
        )}
      </section>
    </div>
  );
}
