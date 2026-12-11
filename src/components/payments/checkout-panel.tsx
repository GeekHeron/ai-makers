"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, RefreshCw, XCircle } from "lucide-react";
import { useToast } from "@/components/ui/toast-provider";
import type { PaymentOrder } from "@/types";

interface CheckoutPanelProps {
  serviceId: string;
  title: string;
  amountCents: number;
  mockPossible: boolean;
}

const statusLabel: Record<string, string> = {
  pending: "等待支付",
  paid: "支付成功",
  failed: "支付失败",
  cancelled: "已取消",
  refunded: "已退款",
  partially_refunded: "部分退款",
};

export function CheckoutPanel({ serviceId, title, amountCents, mockPossible }: CheckoutPanelProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<PaymentOrder | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [codeUrl, setCodeUrl] = useState("");
  const [provider, setProvider] = useState<"wechat" | "alipay" | "mock" | null>(null);
  const [error, setError] = useState("");
  const orderIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!order || order.status !== "pending") return;
    const timer = window.setInterval(async () => {
      try {
        const response = await fetch(`/api/v1/payments/orders/${order.id}`, { cache: "no-store" });
        const result = await response.json() as {
          success: boolean;
          data?: { order: PaymentOrder };
        };
        if (result.success && result.data?.order) setOrder(result.data.order);
      } catch {
        // 轮询失败不打断用户，下次继续。
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [order]);

  async function createOrder() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/v1/payments/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceId }),
      });
      const result = await response.json() as {
        success: boolean;
        data?: { order: PaymentOrder; qrDataUrl?: string; codeUrl: string; provider: "wechat" | "alipay" | "mock" };
        error?: { message: string };
      };
      if (!response.ok || !result.success || !result.data) throw new Error(result.error?.message ?? "下单失败");
      orderIdRef.current = result.data.order.id;
      setOrder(result.data.order);
      setQrDataUrl(result.data.qrDataUrl ?? "");
      setCodeUrl(result.data.codeUrl);
      setProvider(result.data.provider);
      toast("订单已创建，请扫码支付", "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "下单失败");
    } finally {
      setLoading(false);
    }
  }

  async function confirmMock() {
    if (!orderIdRef.current || !order) return;
    setLoading(true);
    try {
      const response = await fetch("/api/v1/payments/notify/mock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: `mock_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`,
          orderNo: order.order_no,
          paid: true,
        }),
      });
      const result = await response.json() as { success: boolean; error?: { message: string } };
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "确认失败");
      const detail = await fetch(`/api/v1/payments/orders/${order.id}`, { cache: "no-store" });
      const detailResult = await detail.json() as { success: boolean; data?: { order: PaymentOrder } };
      if (detailResult.success && detailResult.data?.order) setOrder(detailResult.data.order);
    } catch (err) {
      toast(err instanceof Error ? err.message : "确认失败", "info");
    } finally {
      setLoading(false);
    }
  }

  async function cancelOrder() {
    if (!order) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/v1/payments/orders/${order.id}`, { method: "DELETE" });
      const result = await response.json() as { success: boolean; error?: { message: string } };
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "取消失败");
      setOrder({ ...order, status: "cancelled" });
      toast("订单已取消", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "取消失败", "info");
    } finally {
      setLoading(false);
    }
  }

  const paid = order?.status === "paid";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">订单金额</p>
          <p className="mt-1 text-3xl font-bold text-brand-700">¥{(amountCents / 100).toFixed(2)}</p>
        </div>
        {order ? <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-ink-600">{statusLabel[order.status] ?? order.status}</span> : null}
      </div>
      <p className="mt-3 text-sm text-ink-600">服务：{title}</p>

      {error ? <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}

      {!order ? (
        <button
          type="button"
          onClick={createOrder}
          disabled={loading}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          创建订单并生成支付二维码
        </button>
      ) : paid ? (
        <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
          <p className="mt-2 text-sm font-semibold text-emerald-800">支付成功</p>
          <p className="mt-1 text-xs text-emerald-700">订单号 {order.order_no}</p>
          <Link href="/dashboard/orders" className="mt-4 inline-flex rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">查看我的订单</Link>
        </div>
      ) : order.status === "cancelled" || order.status === "failed" ? (
        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5 text-center">
          <XCircle className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-ink-700">订单已结束</p>
          <button type="button" onClick={createOrder} className="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white">重新下单</button>
        </div>
      ) : (
        <div className="mt-6">
          {qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img loading="lazy" decoding="async" src={qrDataUrl} alt="支付二维码" className="mx-auto h-56 w-56 rounded-lg border border-slate-100" />
          ) : (
            <p className="break-all rounded-lg bg-slate-50 p-3 text-xs text-ink-600">支付链接：{codeUrl}</p>
          )}
          <p className="mt-3 text-center text-xs text-ink-400">
            {provider === "wechat"
              ? "请使用微信「扫一扫」支付，支付完成后页面会自动更新。"
              : provider === "alipay"
                ? "请使用支付宝「扫一扫」支付，支付完成后页面会自动更新。"
                : "当前为 Mock 支付模式，不会产生真实扣款。"}
          </p>
          <p className="mt-1 break-all text-center text-[11px] text-ink-400">订单号 {order.order_no}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {mockPossible && provider === "mock" ? (
              <button type="button" onClick={confirmMock} disabled={loading} className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                <CheckCircle2 className="h-4 w-4" /> 模拟确认支付
              </button>
            ) : null}
            <button type="button" onClick={() => fetch(`/api/v1/payments/orders/${order.id}`, { cache: "no-store" }).then((r) => r.json()).then((r: { success: boolean; data?: { order: PaymentOrder } }) => { if (r.success && r.data?.order) setOrder(r.data.order); })} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-ink-600">
              <RefreshCw className="h-4 w-4" /> 刷新状态
            </button>
            <button type="button" onClick={cancelOrder} disabled={loading} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-ink-500 disabled:opacity-50">取消订单</button>
          </div>
        </div>
      )}
    </div>
  );
}
