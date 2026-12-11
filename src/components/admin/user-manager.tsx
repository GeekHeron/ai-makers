"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Loader2, Search, ShieldCheck, UserRoundCheck, UserRoundX } from "lucide-react";
import type { AdminUserItem, Paginated } from "@/types";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/toast-provider";

interface UserManagerProps {
  initial: Paginated<AdminUserItem>;
  q: string;
  page: number;
  isSuper: boolean;
  currentUserId: string;
}

const roleLabels: Record<string, string> = { member: "普通创客", verified: "认证创客", moderator: "内容管理员", admin: "超级管理员" };

export function UserManager({ initial, q: initialQ, page, isSuper, currentUserId }: UserManagerProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [keyword, setKeyword] = useState(initialQ);
  const [busy, setBusy] = useState<string | null>(null);

  function navigate(nextQ: string, nextPage: number) {
    const params = new URLSearchParams();
    if (nextQ) params.set("q", nextQ);
    if (nextPage !== 1) params.set("page", String(nextPage));
    const query = params.toString();
    router.push(`/admin/users${query ? `?${query}` : ""}`);
  }

  async function update(user: AdminUserItem, fields: Record<string, unknown>) {
    setBusy(user.id);
    try {
      const response = await fetch(`/api/v1/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "操作失败");
      toast(result.message);
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "操作失败", "info");
    } finally {
      setBusy(null);
    }
  }

  const isSelf = (id: string) => id === currentUserId;

  return (
    <div>
      <h1 className="text-2xl font-bold text-ink-900">用户管理</h1>
      <p className="mt-1 text-sm text-ink-500">管理用户角色、认证与封禁状态。敏感操作仅超级管理员可执行，并记入审计日志。</p>

      <form onSubmit={(event) => { event.preventDefault(); navigate(keyword.trim(), 1); }} className="mt-6 flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索用户名或昵称…" className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-brand-400" />
        </div>
        <button type="submit" className="rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700">搜索</button>
      </form>

      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        {initial.items.length > 0 ? initial.items.map((user) => (
          <div key={user.id} className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-5 py-4 last:border-0">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">{user.display_name.slice(0, 1)}</span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink-800">{user.display_name} {isSelf(user.id) ? <span className="ml-1 text-[10px] text-brand-600">(我)</span> : null}</p>
                <p className="truncate text-xs text-ink-400">@{user.username} · {user.postCount} 篇内容 · {new Date(user.created_at).toLocaleDateString("zh-CN")} 注册</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {user.is_banned ? <span className="rounded-md bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700">已封禁</span> : null}
              {user.is_verified ? <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700"><UserRoundCheck className="h-3 w-3" /> 已认证</span> : null}
              {isSuper ? (
                <>
                  <select
                    value={user.role}
                    disabled={busy === user.id || isSelf(user.id)}
                    onChange={(event) => update(user, { role: event.target.value })}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-ink-700 outline-none focus:border-brand-400 disabled:opacity-50"
                  >
                    {Object.entries(roleLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                  <button type="button" disabled={busy === user.id || isSelf(user.id)} onClick={() => update(user, { is_banned: !user.is_banned })} className={cn("inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition disabled:opacity-50", user.is_banned ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50" : "border-rose-200 text-rose-600 hover:bg-rose-50")}>
                    {user.is_banned ? <UserRoundCheck className="h-3.5 w-3.5" /> : <UserRoundX className="h-3.5 w-3.5" />}
                    {user.is_banned ? "解封" : "封禁"}
                  </button>
                  <button type="button" disabled={busy === user.id} onClick={() => update(user, { is_verified: !user.is_verified })} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-ink-600 transition hover:border-brand-300 disabled:opacity-50">
                    <ShieldCheck className="h-3.5 w-3.5" /> {user.is_verified ? "取消认证" : "认证"}
                  </button>
                </>
              ) : <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] text-ink-500">{roleLabels[user.role] ?? user.role}</span>}
              {busy === user.id ? <Loader2 className="h-4 w-4 animate-spin text-brand-600" /> : null}
            </div>
          </div>
        )) : (
          <p className="py-16 text-center text-sm text-ink-400">没有找到匹配的用户</p>
        )}
      </div>

      {initial.totalPages > 1 ? (
        <div className="mt-6 flex items-center justify-center gap-2">
          <button type="button" disabled={page <= 1} onClick={() => navigate(initialQ, page - 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-ink-600 transition hover:border-brand-300 disabled:opacity-40"><ChevronLeft className="h-3.5 w-3.5" /> 上一页</button>
          <span className="px-3 text-xs text-ink-500">第 {page} / {initial.totalPages} 页</span>
          <button type="button" disabled={page >= initial.totalPages} onClick={() => navigate(initialQ, page + 1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-ink-600 transition hover:border-brand-300 disabled:opacity-40">下一页 <ChevronRight className="h-3.5 w-3.5" /></button>
        </div>
      ) : null}
    </div>
  );
}
