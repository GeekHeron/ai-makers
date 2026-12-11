"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, Send } from "lucide-react";
import { useToast } from "@/components/ui/toast-provider";

const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-ink-900 outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-50";

const pricingOptions = [
  { value: "free", label: "免费" },
  { value: "freemium", label: "免费增值" },
  { value: "paid", label: "付费" },
];

export default function SubmitToolPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [pricing, setPricing] = useState("freemium");
  const [priceInfo, setPriceInfo] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) return toast("工具名称至少 2 个字符", "info");
    if (description.trim().length < 10) return toast("工具介绍至少 10 个字符", "info");
    if (!websiteUrl.trim()) return toast("请填写官网地址", "info");

    setSaving(true);
    try {
      const response = await fetch("/api/v1/tools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          website_url: websiteUrl.trim(),
          pricing_type: pricing,
          price_info: priceInfo.trim() || null,
        }),
      });
      const result = await response.json() as { success: boolean; message?: string; error?: { message: string } };
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? result.message ?? "提交失败");
      toast(result.message ?? "提交成功");
      router.push("/tools");
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "提交失败", "info");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <Link href="/tools" className="inline-flex items-center gap-1.5 text-sm text-ink-500 transition hover:text-brand-600"><ArrowLeft className="h-4 w-4" /> 返回工具导航</Link>
      <h1 className="mt-6 text-3xl font-bold text-ink-900">提交 AI 工具</h1>
      <p className="mt-2 text-sm text-ink-500">推荐你使用过的优质 AI 工具，提交后进入审核队列，通过后将出现在工具导航中。</p>

      <form onSubmit={submit} className="mt-8 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <div>
          <label className="text-sm font-semibold text-ink-700">工具名称 <span className="text-rose-500">*</span></label>
          <input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} placeholder="例如：通义千问" className={inputClass} />
        </div>
        <div>
          <label className="text-sm font-semibold text-ink-700">工具介绍 <span className="text-rose-500">*</span></label>
          <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={4} maxLength={1000} placeholder="介绍工具的核心能力、适用场景与亮点…" className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-brand-400 focus:bg-white" />
          <p className="mt-1 text-xs text-ink-400">{description.length} / 1000</p>
        </div>
        <div>
          <label className="text-sm font-semibold text-ink-700">官网地址 <span className="text-rose-500">*</span></label>
          <input value={websiteUrl} onChange={(event) => setWebsiteUrl(event.target.value)} type="url" placeholder="https://" className={inputClass} />
        </div>
        <div>
          <label className="text-sm font-semibold text-ink-700">价格类型</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {pricingOptions.map((option) => (
              <button key={option.value} type="button" onClick={() => setPricing(option.value)} className={`rounded-lg px-4 py-2 text-sm font-medium transition ${pricing === option.value ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-500 hover:bg-brand-50"}`}>
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-sm font-semibold text-ink-700">价格说明（选填）</label>
          <input value={priceInfo} onChange={(event) => setPriceInfo(event.target.value)} maxLength={200} placeholder="例如：免费额度 + ¥49/月起" className={inputClass} />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Link href="/tools" className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-ink-600 transition hover:border-brand-300">取消</Link>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} 提交审核
          </button>
        </div>
      </form>
    </div>
  );
}
