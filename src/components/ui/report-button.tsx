"use client";

import { useState } from "react";
import Link from "next/link";
import { Flag, Loader2, X } from "lucide-react";
import { useToast } from "@/components/ui/toast-provider";
import { REPORT_REASON_LABELS, type CreateReportInput } from "@/lib/validations/report";

type Reason = CreateReportInput["reason"];

interface ReportButtonProps {
  targetType: CreateReportInput["target_type"];
  targetId: string;
  isLoggedIn: boolean;
  /** 紧凑模式：只显示图标，适合放在卡片操作栏。 */
  compact?: boolean;
}

export function ReportButton({ targetType, targetId, isLoggedIn, compact = false }: ReportButtonProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<Reason>("spam");
  const [detail, setDetail] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  if (!isLoggedIn) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent("/community")}`}
        className={compact ? "inline-flex items-center gap-1 text-xs text-ink-400 hover:text-brand-600" : "inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-ink-600 hover:border-brand-300"}
        title="登录后举报"
      >
        <Flag className="h-3.5 w-3.5" /> {compact ? null : "举报"}
      </Link>
    );
  }

  async function submit() {
    setLoading(true);
    try {
      const response = await fetch("/api/v1/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target_type: targetType, target_id: targetId, reason, detail: detail || undefined }),
      });
      const result = (await response.json()) as { success: boolean; message?: string; error?: { message: string } };
      if (!response.ok || !result.success) throw new Error(result.error?.message || "提交失败");
      setDone(true);
      toast(result.message ?? "举报已提交");
    } catch (error) {
      toast(error instanceof Error ? error.message : "提交失败", "info");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={compact ? "inline-flex items-center gap-1 text-xs text-ink-400 transition hover:text-brand-600" : "inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-ink-600 transition hover:border-brand-300"}
        title="举报违规内容"
      >
        <Flag className="h-3.5 w-3.5" /> {compact ? null : "举报"}
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label="举报">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink-900">举报违规内容</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="关闭" className="rounded-lg p-1 text-ink-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            {done ? (
              <p className="mt-5 text-sm leading-7 text-ink-600">感谢你的反馈。平台会在 3 个工作日内处理，并通过站内通知向你反馈结果。</p>
            ) : (
              <>
                <p className="mt-2 text-xs leading-6 text-ink-400">请选择举报原因。恶意举报可能影响你的账号信用。</p>
                <div className="mt-4 grid gap-2">
                  {(Object.keys(REPORT_REASON_LABELS) as Reason[]).map((key) => (
                    <label key={key} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition ${reason === key ? "border-brand-400 bg-brand-50 text-brand-700" : "border-slate-200 text-ink-600 hover:border-brand-300"}`}>
                      <input type="radio" name="report-reason" value={key} checked={reason === key} onChange={() => setReason(key)} className="accent-brand-600" />
                      {REPORT_REASON_LABELS[key]}
                    </label>
                  ))}
                </div>
                <textarea
                  value={detail}
                  onChange={(event) => setDetail(event.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder="补充说明（选填，最多 500 字）"
                  className="mt-4 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-ink-800 outline-none focus:border-brand-400 focus:bg-white"
                />
                <button type="button" onClick={() => void submit()} disabled={loading} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Flag className="h-4 w-4" />}
                  提交举报
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
