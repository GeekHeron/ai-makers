import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { ConfigRequired } from "@/components/community/config-required";
import { OrderManager } from "@/components/admin/order-manager";
import { requireAdminPage } from "@/lib/admin-page";
import { getSupabaseAdminClient } from "@/lib/supabase/server";
import type { PaymentOrder } from "@/types";

export const metadata: Metadata = { title: "订单管理" };
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminOrdersPage({ searchParams }: Props) {
  const ctx = await requireAdminPage();
  if (!ctx) return <ConfigRequired title="订单管理" />;

  const raw = await searchParams;
  const page = Math.max(1, Number((Array.isArray(raw.page) ? raw.page[0] : raw.page) ?? "1") || 1);
  const pageSize = 20;
  const admin = getSupabaseAdminClient();

  let orders: PaymentOrder[] = [];
  let total = 0;
  if (admin) {
    const { data, count } = await admin
      .from("payment_orders")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range((page - 1) * pageSize, page * pageSize - 1);
    orders = (data ?? []) as PaymentOrder[];
    total = count ?? 0;
  }

  return (
    <AdminShell user={ctx.user}>
      <div>
        <h1 className="text-2xl font-bold text-ink-900">订单管理</h1>
        <p className="mt-1 text-sm text-ink-500">查看平台全部订单、服务费与发票申请，可发起退款。</p>
      </div>
      <div className="mt-6">
        <OrderManager orders={orders} total={total} page={page} pageSize={pageSize} />
      </div>
    </AdminShell>
  );
}
