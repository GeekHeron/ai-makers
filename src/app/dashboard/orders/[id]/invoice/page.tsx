import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ConfigNotice } from "@/components/dashboard/config-notice";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { InvoiceForm } from "@/components/payments/invoice-form";
import { getCurrentSession } from "@/lib/auth/session";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

type Props = { params: Promise<{ id: string }> };
export const metadata: Metadata = { title: "申请发票" };
export const dynamic = "force-dynamic";

export default async function InvoicePage({ params }: Props) {
  if (!isSupabaseConfigured()) return <ConfigNotice />;
  const session = await getCurrentSession();
  if (!session) redirect("/login?next=%2Fdashboard%2Forders");
  if (!session.profile) return <ConfigNotice />;

  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await getSupabaseServerClient();
  if (!supabase) return <ConfigNotice />;

  const { data: order } = await supabase.from("payment_orders").select("*").eq("id", id).maybeSingle();
  if (!order || order.buyer_id !== session.user.id) notFound();
  if (!["paid", "partially_refunded", "refunded"].includes(order.status)) {
    return (
      <DashboardShell user={{ displayName: session.profile.display_name, username: session.profile.username, avatarUrl: session.profile.avatar_url, role: session.profile.role, email: session.user.email ?? null }}>
        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">该订单尚未支付，不能申请发票。</p>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell user={{ displayName: session.profile.display_name, username: session.profile.username, avatarUrl: session.profile.avatar_url, role: session.profile.role, email: session.user.email ?? null }}>
      <Link href="/dashboard/orders" className="inline-flex items-center gap-1.5 text-sm text-ink-500 transition hover:text-brand-600"><ArrowLeft className="h-4 w-4" /> 返回订单</Link>
      <h1 className="mt-6 text-2xl font-bold text-ink-900">申请发票</h1>
      <p className="mt-2 text-sm text-ink-500">订单 {order.order_no} · 金额 ¥{(order.amount_cents / 100).toFixed(2)}</p>
      <InvoiceForm orderId={id} initial={{ title: order.invoice_title, taxNo: order.invoice_tax_no, email: order.invoice_email }} />
    </DashboardShell>
  );
}
