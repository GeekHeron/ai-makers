import { ShieldCheck } from "lucide-react";
import type { UserRole } from "@/types";
import { AdminNav } from "./admin-nav";

interface AdminShellProps {
  children: React.ReactNode;
  user: { displayName: string; username: string; role: UserRole };
}

export function AdminShell({ children, user }: AdminShellProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-[230px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><ShieldCheck className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink-900">管理后台</p>
                <p className="truncate text-xs text-ink-400">{user.displayName} · {user.role === "admin" ? "超级管理员" : "内容管理员"}</p>
              </div>
            </div>
            <div className="mt-4 border-t border-slate-100 pt-3">
              <AdminNav role={user.role} />
            </div>
          </div>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
