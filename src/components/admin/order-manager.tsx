"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw } from "lucide-react";
import { useToast } from "@/components/ui/toast-provider";
import type { PaymentOrder } from "@/types";

interface OrderManagerProps {
  orders: PaymentOrder[];
  total: number;
  page: number;
  pageSize: number;
}

const statusLabel: Record<string, string> = {
  pending: "等待支付",
  paid: "支付成功",
  failed: "支付失败",
  cancelled: "已取消",
  refunded: "已退款",
  partially_refunded: "部分退款",
};

export function OrderManager({ orders, total, page, pageSize }: OrderManagerProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [refunding, setRefunding] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  async function submitRefund(order: PaymentOrder) {
    const cents = Math.round(Number(amount) * 100);
    if (!Number.isFinite(cents) || cents < 1) return toast("请输入有效退款金额", "info");
    setBusy(true);
    try {
      const response = await fetch(`/api/v1/payments/orders/${order.id}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountCents: cents, reason: reason.trim() || "用户申请退款" }),
      });
      const result = await response.json() as { success: boolean; error?: { message: string } };
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "退款失败");
      toast("退款已提交", "success");
      setRefunding(null);
      setAmount("");
      setReason("");
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "退款失败", "info");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="text-sm text-ink-500">共 {total} 笔订单 · 第 {page} 页（每页 {pageSize} 笔）</p>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-card">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wider text-ink-400">
            <tr>
              <th className="px-4 py-3">订单</th>
              <th className="px-4 py-3">金额</th>
              <th className="px-4 py-3">平台服务费</th>
              <th className="px-4 py-3">状态</th>
              <th className="px-4 py-3">发票</th>
              <th className="px-4 py-3">操作</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="border-t border-slate-100">
                <td className="px-4 py-3">
                  <p className="font-semibold text-ink-800">{order.title}</p>
                  <p className="mt-0.5 text-xs text-ink-400">{order.order_no} · {new Date(order.created_at).toLocaleString("zh-CN")}</p>
                  <p className="mt-0.5 text-xs text-ink-400">买家 {order.buyer_id.slice(0, 8)} · 卖家 {order.seller_id.slice(0, 8)}</p>
                </td>
                <td className="px-4 py-3 font-semibold">¥{(order.amount_cents / 100).toFixed(2)}</td>
                <td className="px-4 py-3 text-ink-500">¥{(order.platform_fee_cents / 100).toFixed(2)}</td>
                <td className="px-4 py-3"><span className="rounded-md bg-slate-100 px-2 py-1 text-xs">{statusLabel[order.status] ?? order.status}</span></td>
                <td className="px-4 py-3 text-xs text-ink-500">{order.invoice_title ?? "未申请"}</td>
                <td className="px-4 py-3">
                  {["paid", "partially_refunded"].includes(order.status) ? (
                    <button
                      type="button"
                      onClick={() => setRefunding(refunding === order.id ? null : order.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-ink-600 transition hover:border-brand-300 hover:text-brand-700"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> 退款
                    </button>
                  ) : (
                    <span className="text-xs text-ink-400">—</span>
                  )}
                  {refunding === order.id ? (
                    <div className="mt-3 w-64 rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <input
                        type="number"
                        min={0.01}
                        max={(order.amount_cents - order.refunded_cents) / 100}
                        step={0.01}
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                        placeholder={`最多 ¥${((order.amount_cents - order.refunded_cents) / 100).toFixed(2)}`}
                        className="h-9 w-full rounded-lg border border-slate-200 px-2 text-sm"
                      />
                      <input
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        placeholder="退款原因"
                        maxLength={80}
                        className="mt-2 h-9 w-full rounded-lg border border-slate-200 px-2 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => submitRefund(order)}
                        disabled={busy}
                        className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} 确认退款
                      </button>
                    </div>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {orders.length === 0 ? <p className="py-12 text-center text-sm text-ink-400">暂无订单</p> : null}
    </div>
  );
}
