"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import { useToast } from "@/components/ui/toast-provider";

const inputClass = "h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-ink-900 outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-50";

interface InvoiceFormProps {
  orderId: string;
  initial?: { title: string | null; taxNo: string | null; email: string | null };
}

export function InvoiceForm({ orderId, initial }: InvoiceFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [taxNo, setTaxNo] = useState(initial?.taxNo ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch(`/api/v1/payments/orders/${orderId}/invoice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, taxNo: taxNo || null, email }),
      });
      const result = await response.json() as { success: boolean; message?: string; error?: { message: string } };
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? result.message ?? "提交失败");
      toast("发票申请已提交", "success");
      router.push("/dashboard/orders");
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "提交失败", "info");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
      <div>
        <label className="text-sm font-semibold text-ink-700">发票抬头 <span className="text-rose-500">*</span></label>
        <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} className={inputClass} placeholder="公司名称或个人姓名" />
      </div>
      <div>
        <label className="text-sm font-semibold text-ink-700">税号（选填）</label>
        <input value={taxNo} onChange={(event) => setTaxNo(event.target.value)} maxLength={30} className={inputClass} placeholder="企业发票请填写统一社会信用代码" />
      </div>
      <div>
        <label className="text-sm font-semibold text-ink-700">接收邮箱 <span className="text-rose-500">*</span></label>
        <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={120} className={inputClass} placeholder="用于后续接收电子发票" />
      </div>
      <p className="text-xs leading-5 text-ink-400">当前仅记录发票申请信息；平台尚未接入税局/支付渠道电子发票，开通后会按此信息开具。</p>
      <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        提交申请
      </button>
    </form>
  );
}
