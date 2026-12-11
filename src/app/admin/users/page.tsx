import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { ConfigRequired } from "@/components/community/config-required";
import { UserManager } from "@/components/admin/user-manager";
import { requireAdminPage } from "@/lib/admin-page";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { listUsers } from "@/lib/data/admin";

export const metadata: Metadata = { title: "用户管理" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminUsersPage({ searchParams }: Props) {
  const ctx = await requireAdminPage();
  if (!ctx) return <ConfigRequired title="用户管理" />;
  if (!ctx.isSuper) {
    return (
      <AdminShell user={ctx.user}>
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-card">
          <h1 className="text-2xl font-bold text-ink-900">无权访问</h1>
          <p className="mt-3 text-sm text-ink-500">用户管理仅超级管理员可访问。</p>
        </div>
      </AdminShell>
    );
  }

  const raw = await searchParams;
  const q = (Array.isArray(raw.q) ? raw.q[0] : raw.q) ?? "";
  const page = Number((Array.isArray(raw.page) ? raw.page[0] : raw.page) ?? "1") || 1;

  const admin = getSupabaseAdminClient();
  const data = admin
    ? await listUsers(admin, { q, page, pageSize: 15 }).catch(() => ({ items: [], total: 0, page, pageSize: 15, totalPages: 0 }))
    : { items: [], total: 0, page, pageSize: 15, totalPages: 0 };

  return (
    <AdminShell user={ctx.user}>
      <UserManager initial={data} q={q} page={page} isSuper={ctx.isSuper} currentUserId={ctx.userId} />
    </AdminShell>
  );
}
