"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, Send } from "lucide-react";
import type { MarketRequestDetail, ServiceDetail } from "@/types";
import { useToast } from "@/components/ui/toast-provider";
import { ContactEditor } from "@/components/ui/contact-editor";

interface ListingEditorProps {
  kind: "service" | "request";
  initial?: ServiceDetail | MarketRequestDetail | null;
  categories: string[];
}

const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-ink-900 outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-50";

const defaultServiceCategories = ["AI 工作流搭建", "AI 内容生产", "AI 智能体开发", "AI 网站开发", "AI 数据分析", "AI 设计", "其他"];
const defaultRequestCategories = ["AI 工作流搭建", "AI 内容生产", "AI 智能体开发", "AI 网站开发", "AI 数据分析", "其他"];

export function ListingEditor({ kind, initial, categories }: ListingEditorProps) {
  const router = useRouter();
  const { toast } = useToast();
  const isService = kind === "service";
  const isEdit = Boolean(initial);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [category, setCategory] = useState(initial?.category ?? categories[0] ?? "");
  const [price, setPrice] = useState(kind === "service" ? (initial as ServiceDetail | undefined)?.price_info ?? "" : (initial as MarketRequestDetail | undefined)?.budget ?? "");
  const [priceCents, setPriceCents] = useState(
    kind === "service" && (initial as ServiceDetail | undefined)?.price_cents
      ? String(((initial as ServiceDetail).price_cents as number) / 100)
      : ""
  );
  const [techRequirements, setTechRequirements] = useState(
    !isService ? ((initial as MarketRequestDetail | undefined)?.tech_requirements ?? []).join("\n") : "",
  );
  const [projectDuration, setProjectDuration] = useState(
    !isService ? (initial as MarketRequestDetail | undefined)?.project_duration ?? "" : "",
  );
  const [saving, setSaving] = useState(false);

  const listHref = kind === "service" ? "/market" : "/requests";
  const defaults = kind === "service" ? defaultServiceCategories : defaultRequestCategories;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (title.trim().length < 4) return toast("标题至少 4 个字符", "info");
    if (description.trim().length < 10) return toast("描述至少 10 个字符", "info");

    let onlinePriceCents: number | null = null;
    if (isService && priceCents.trim()) {
      const yuan = Number(priceCents);
      if (!Number.isFinite(yuan) || yuan < 1 || yuan > 1000000) {
        return toast("在线支付价格需在 1 元至 100 万元之间", "info");
      }
      onlinePriceCents = Math.round(yuan * 100);
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
      [kind === "service" ? "price_info" : "budget"]: price.trim() || null,
      ...(isService
        ? { price_cents: onlinePriceCents }
        : {
            tech_requirements: techRequirements.split(/[\n，,]/).map((item) => item.trim()).filter(Boolean).slice(0, 10),
            project_duration: projectDuration.trim() || null,
          }),
    };

    setSaving(true);
    try {
      const endpoint = kind === "service" ? "/api/v1/services" : "/api/v1/requests";
      const response = await fetch(isEdit ? `${endpoint}/${initial?.id}` : endpoint, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as {
        success: boolean;
        data?: { service?: { id: string }; request?: { id: string } };
        message?: string;
        error?: { message: string };
      };
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? result.message ?? "保存失败");

      toast(result.message ?? "已保存");
      const id = result.data?.service?.id ?? result.data?.request?.id ?? initial?.id;
      router.push(id ? `/market/${id}` : listHref);
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "保存失败", "info");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Link href={listHref} className="inline-flex items-center gap-1.5 text-sm text-ink-500 transition hover:text-brand-600"><ArrowLeft className="h-4 w-4" /> 返回</Link>
      <h1 className="mt-6 text-3xl font-bold text-ink-900">{isEdit ? "编辑" : "发布"}{isService ? "AI 服务" : "商业需求"}</h1>
      <p className="mt-2 text-sm text-ink-500">填写内容后提交审核，通过后将在商业市场公开展示。平台仅提供信息撮合，不含支付与资金托管。</p>

      <form onSubmit={submit} className="mt-8 space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <h2 className="text-lg font-bold text-ink-900">基本信息</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-sm font-semibold text-ink-700">标题 <span className="text-rose-500">*</span></label>
              <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder={isService ? "例如：企业级 AI 客服工作流搭建" : "例如： needing AI 智能体开发团队"} className={inputClass} />
            </div>
            <div>
              <label className="text-sm font-semibold text-ink-700">分类 <span className="text-rose-500">*</span></label>
              <select value={category} onChange={(event) => setCategory(event.target.value)} className={inputClass}>
                {Array.from(new Set([...categories, ...defaults])).map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-semibold text-ink-700">{isService ? "价格信息" : "预算"}</label>
              <input value={price} onChange={(event) => setPrice(event.target.value)} maxLength={80} placeholder={isService ? "例如：¥12,000 起/项目" : "例如：预算 ¥40,000 - ¥70,000"} className={inputClass} />
            </div>
            {isService ? (
              <div className="sm:col-span-2">
                <label className="text-sm font-semibold text-ink-700">在线支付价格（元）</label>
                <input
                  type="number"
                  min={1}
                  max={1000000}
                  step={0.01}
                  value={priceCents}
                  onChange={(event) => setPriceCents(event.target.value)}
                  placeholder="例如：12000"
                  className={inputClass}
                />
                <p className="mt-1 text-xs text-ink-400">填写后买家可直接扫码下单；留空则仅展示「价格面议」并走线下联系。平台按订单金额收取服务费。</p>
              </div>
            ) : null}
            <div className="sm:col-span-2">
              <label className="text-sm font-semibold text-ink-700">详细描述 <span className="text-rose-500">*</span></label>
              <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={5000} rows={8} placeholder={isService ? "介绍服务内容、交付物、周期与团队经验…" : "描述需求背景、期望交付物、时间要求与协作方式…"} className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-ink-900 outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-50" />
              <p className="mt-1 text-xs text-ink-400">{description.length} / 5000</p>
            </div>
            {!isService ? (
              <>
                <div>
                  <label className="text-sm font-semibold text-ink-700">项目周期（选填）</label>
                  <input value={projectDuration} onChange={(event) => setProjectDuration(event.target.value)} maxLength={60} placeholder="例如：2 个月 / 长期合作" className={inputClass} />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-sm font-semibold text-ink-700">技术要求（每行一条，选填）</label>
                  <textarea value={techRequirements} onChange={(event) => setTechRequirements(event.target.value)} rows={4} maxLength={2000} placeholder={"例如：熟悉大模型微调\n有私有化部署经验"} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none transition focus:border-brand-400 focus:bg-white" />
                </div>
              </>
            ) : null}
          </div>
        </section>

        <div className="flex items-center justify-end gap-3">
          <Link href={listHref} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-ink-600 transition hover:border-brand-300">取消</Link>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {isEdit ? "保存修改" : "提交审核"}
          </button>
        </div>
      </form>

      {!isService ? (
        <div className="mt-6">
          <ContactEditor hint="仅在你接受服务商申请后向对方展示" />
        </div>
      ) : null}
    </div>
  );
}
