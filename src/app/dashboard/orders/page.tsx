import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ReceiptText } from "lucide-react";
import { ConfigNotice } from "@/components/dashboard/config-notice";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getCurrentSession } from "@/lib/auth/session";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { PaymentOrder } from "@/types";

export const metadata: Metadata = { title: "我的订单" };
export const dynamic = "force-dynamic";

const statusLabel: Record<string, string> = {
  pending: "等待支付",
  paid: "支付成功",
  failed: "支付失败",
  cancelled: "已取消",
  refunded: "已退款",
  partially_refunded: "部分退款",
};

function OrderList({ orders, role }: { orders: PaymentOrder[]; role: "buyer" | "seller" }) {
  if (orders.length === 0) {
    return <p className="mt-4 rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-ink-400">暂无{role === "buyer" ? "购买" : "销售"}订单</p>;
  }
  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
      {orders.map((order) => (
        <div key={order.id} className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-5 py-4 last:border-0">
          <div className="min-w-0 flex-1">
            <Link href={`/market/${order.service_id}`} className="block truncate text-sm font-semibold text-ink-800 transition hover:text-brand-700">{order.title}</Link>
            <p className="mt-1 text-xs text-ink-400">{new Date(order.created_at).toLocaleString("zh-CN")} · {order.order_no}</p>
          </div>
          <span className="text-sm font-semibold text-ink-800">¥{(order.amount_cents / 100).toFixed(2)}</span>
          {role === "seller" ? <span className="text-xs text-ink-400">预计入账 ¥{(order.seller_amount_cents / 100).toFixed(2)}</span> : null}
          <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-ink-600">{statusLabel[order.status] ?? order.status}</span>
          {role === "buyer" && ["paid", "partially_refunded", "refunded"].includes(order.status) ? (
            <Link href={`/dashboard/orders/${order.id}/invoice`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-ink-600 transition hover:border-brand-300 hover:text-brand-700">
              <ReceiptText className="h-3.5 w-3.5" /> {order.invoice_title ? "修改发票" : "申请发票"}
            </Link>
          ) : null}
          {order.status === "pending" && role === "buyer" ? (
            <Link href={`/checkout/${order.service_id}`} className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white">继续支付</Link>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export default async function OrdersPage() {
  if (!isSupabaseConfigured()) return <ConfigNotice />;
  const session = await getCurrentSession();
  if (!session) redirect("/login?next=%2Fdashboard%2Forders");
  if (!session.profile) return <ConfigNotice />;
  const supabase = await getSupabaseServerClient();
  if (!supabase) return <ConfigNotice />;

  const [bought, sold] = await Promise.all([
    supabase.from("payment_orders").select("*").eq("buyer_id", session.user.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("payment_orders").select("*").eq("seller_id", session.user.id).order("created_at", { ascending: false }).limit(50),
  ]);

  return (
    <DashboardShell
      user={{
        displayName: session.profile.display_name,
        username: session.profile.username,
        avatarUrl: session.profile.avatar_url,
        role: session.profile.role,
        email: session.user.email ?? null,
      }}
    >
      <div>
        <h1 className="text-2xl font-bold text-ink-900">我的订单</h1>
        <p className="mt-1 text-sm text-ink-500">查看购买与销售订单、退款状态与发票申请。</p>
      </div>

      <section className="mt-8">
        <h2 className="text-lg font-bold text-ink-900">我购买的</h2>
        <OrderList orders={(bought.data ?? []) as PaymentOrder[]} role="buyer" />
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-bold text-ink-900">我销售的</h2>
        <OrderList orders={(sold.data ?? []) as PaymentOrder[]} role="seller" />
      </section>
    </DashboardShell>
  );
}
