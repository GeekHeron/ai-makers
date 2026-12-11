import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { ConfigRequired } from "@/components/community/config-required";
import { ReportManager } from "@/components/admin/report-manager";
import { requireAdminPage } from "@/lib/admin-page";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { listReports } from "@/lib/data/admin";

export const metadata: Metadata = { title: "举报处理" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminReportsPage({ searchParams }: Props) {
  const ctx = await requireAdminPage();
  if (!ctx) return <ConfigRequired title="举报处理" />;

  const raw = await searchParams;
  const statusRaw = (Array.isArray(raw.status) ? raw.status[0] : raw.status) ?? "pending";
  const status = ["pending", "resolved", "rejected"].includes(statusRaw) ? statusRaw : "pending";
  const page = Number((Array.isArray(raw.page) ? raw.page[0] : raw.page) ?? "1") || 1;

  const admin = getSupabaseAdminClient();
  const data = admin
    ? await listReports(admin, { status, page, pageSize: 15 }).catch(() => ({ items: [], total: 0, page, pageSize: 15, totalPages: 0 }))
    : { items: [], total: 0, page, pageSize: 15, totalPages: 0 };

  return (
    <AdminShell user={ctx.user}>
      <ReportManager initial={data} status={status} />
    </AdminShell>
  );
}
