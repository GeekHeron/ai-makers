"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import type { NotificationItem } from "@/lib/data/notifications";
import { useToast } from "@/components/ui/toast-provider";
import { cn } from "@/lib/utils";

const typeLabel: Record<string, string> = {
  comment: "评论",
  vote: "点赞",
  follow: "关注",
  application: "合作申请",
  application_result: "申请结果",
  review_result: "审核结果",
  payment: "支付",
  payment_refund: "退款",
  system: "系统",
};

export function NotificationCenter({
  initialItems,
  initialUnread,
}: {
  initialItems: NotificationItem[];
  initialUnread: number;
}) {
  const { toast } = useToast();
  const [items, setItems] = useState(initialItems);
  const [unread, setUnread] = useState(initialUnread);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [busy, setBusy] = useState(false);

  async function load(unreadFilter = unreadOnly) {
    const response = await fetch(`/api/v1/notifications?pageSize=50${unreadFilter ? "&unread=1" : ""}`, { cache: "no-store" });
    const result = await response.json() as {
      success: boolean;
      data?: { items: NotificationItem[]; unreadCount: number };
    };
    if (result.success && result.data) {
      setItems(result.data.items);
      setUnread(result.data.unreadCount);
    }
  }

  async function markRead(ids?: string[]) {
    setBusy(true);
    try {
      const response = await fetch("/api/v1/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ids ? { ids } : {}),
      });
      const result = await response.json() as { success: boolean; data?: { updated: number }; error?: { message: string } };
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "操作失败");
      toast(result.data?.updated ? `已标记 ${result.data.updated} 条为已读` : "没有未读消息", "info");
      await load();
    } catch (error) {
      toast(error instanceof Error ? error.message : "操作失败", "info");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-brand-600" />
          <h2 className="text-base font-bold text-ink-900">消息通知</h2>
          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">{unread} 条未读</span>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => { const next = !unreadOnly; setUnreadOnly(next); void load(next); }} className={cn("rounded-lg border px-3 py-1.5 text-xs font-medium transition", unreadOnly ? "border-brand-200 bg-brand-50 text-brand-700" : "border-slate-200 text-ink-500 hover:text-brand-700")}>
            {unreadOnly ? "只看未读" : "全部消息"}
          </button>
          <button type="button" disabled={busy || unread === 0} onClick={() => void markRead()} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50">
            <CheckCheck className="h-3.5 w-3.5" /> 全部已读
          </button>
        </div>
      </div>

      <div className="mt-5 space-y-2">
        {items.length > 0 ? items.map((item) => (
          <div key={item.id} className={cn("flex items-start gap-3 rounded-xl border p-3", item.is_read ? "border-slate-100 bg-white" : "border-brand-100 bg-brand-50/40")}>
            <span className="mt-0.5 rounded-md bg-white px-2 py-1 text-[10px] font-semibold text-brand-700 shadow-sm">{typeLabel[item.type] ?? item.type}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink-800">{item.title}</p>
              {item.content ? <p className="mt-0.5 line-clamp-2 text-xs text-ink-500">{item.content}</p> : null}
              <p className="mt-1 text-[11px] text-ink-400">{new Date(item.created_at).toLocaleString("zh-CN")}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {item.link ? <Link href={item.link} className="text-xs font-semibold text-brand-600 hover:underline">查看</Link> : null}
              {!item.is_read ? (
                <button type="button" disabled={busy} onClick={() => void markRead([item.id])} className="text-[11px] text-ink-400 hover:text-brand-700 disabled:opacity-50">标为已读</button>
              ) : null}
            </div>
          </div>
        )) : (
          <p className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-ink-400">暂无消息{unreadOnly ? "（未读）" : ""}</p>
        )}
      </div>
      {busy ? <Loader2 className="mx-auto mt-4 h-4 w-4 animate-spin text-brand-600" /> : null}
    </div>
  );
}
