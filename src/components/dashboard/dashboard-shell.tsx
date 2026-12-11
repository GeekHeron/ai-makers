import Link from "next/link";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import type { UserRole } from "@/types";

interface DashboardShellProps {
  children: React.ReactNode;
  user: {
    displayName: string;
    username: string;
    avatarUrl: string | null;
    role: UserRole;
    email: string | null;
  };
}

const roleLabels: Record<UserRole, string> = {
  member: "普通用户",
  verified: "认证用户",
  moderator: "内容管理员",
  admin: "超级管理员",
};

export function DashboardShell({ children, user }: DashboardShellProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
            <div className="flex items-center gap-3">
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img loading="lazy" decoding="async" src={user.avatarUrl} alt="" className="h-11 w-11 rounded-full object-cover ring-2 ring-brand-100" />
              ) : (
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-indigo-600 text-sm font-bold text-white">
                  {user.displayName.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink-900">{user.displayName}</p>
                <p className="truncate text-xs text-ink-400">@{user.username}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-ink-500">
              <ShieldCheck className="h-3.5 w-3.5 text-brand-600" /> {roleLabels[user.role]}
            </div>
            <div className="mt-4 border-t border-slate-100 pt-3">
              <DashboardSidebar />
            </div>
          </div>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
      <p className="mt-8 text-center text-xs text-ink-400">
        <Link href={`/u/${user.username}`} className="inline-flex items-center gap-1 hover:text-brand-600">
          查看公开主页 <ExternalLink className="h-3 w-3" />
        </Link>
      </p>
    </div>
  );
}
