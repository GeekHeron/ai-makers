"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, Send, Sparkles } from "lucide-react";
import type { ProductDetail } from "@/types";
import dynamic from "next/dynamic";
const MarkdownEditor = dynamic(
  () => import("@/components/community/markdown-editor").then((module) => module.MarkdownEditor),
  { ssr: false, loading: () => <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-slate-50" /> },
);
import { ImageUpload, MultiImageUpload } from "@/components/ui/image-upload";
import { useToast } from "@/components/ui/toast-provider";

interface ProductEditorProps {
  initial?: ProductDetail | null;
  categories: string[];
}

const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-ink-900 outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-50";
const textareaClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-ink-900 outline-none transition focus:border-brand-400 focus:bg-white";

function parseLines(value: string, max: number): string[] {
  return value.split(/[\n，,]/).map((item) => item.trim()).filter(Boolean).slice(0, max);
}

export function ProductEditor({ initial, categories }: ProductEditorProps) {
  const router = useRouter();
  const { toast } = useToast();
  const isEdit = Boolean(initial);
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [category, setCategory] = useState(initial?.category ?? categories[0] ?? "AI 智能体");
  const [tags, setTags] = useState((initial?.tags ?? []).join(", "));
  const [websiteUrl, setWebsiteUrl] = useState(initial?.website_url ?? "");
  const [logoUrl, setLogoUrl] = useState<string | null>(initial?.logo_url ?? null);
  const [coverUrl, setCoverUrl] = useState<string | null>(initial?.cover_url ?? null);
  const [videoUrl, setVideoUrl] = useState(initial?.video_url ?? "");
  const [screenshots, setScreenshots] = useState<string[]>(initial?.screenshots ?? []);
  const [features, setFeatures] = useState((initial?.features ?? []).join("\n"));
  const [useCases, setUseCases] = useState((initial?.use_cases ?? []).join("\n"));
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) return toast("产品名称至少 2 个字符", "info");
    if (description.trim().length < 10) return toast("请用至少 10 个字符介绍产品", "info");

    const payload = {
      name: name.trim(),
      description: description.trim(),
      content: content.trim() || null,
      category,
      tags: parseLines(tags, 8),
      website_url: websiteUrl.trim() || null,
      logo_url: logoUrl,
      cover_url: coverUrl,
      video_url: videoUrl.trim() || null,
      screenshots,
      features: parseLines(features, 10),
      use_cases: parseLines(useCases, 10),
    };

    setSaving(true);
    try {
      const response = await fetch(isEdit ? `/api/v1/products/${initial?.id}` : "/api/v1/products", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as {
        success: boolean;
        data?: { product?: { slug: string } };
        message?: string;
        error?: { message: string };
      };
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? result.message ?? "保存失败");

      toast(result.message ?? "已保存", "info");
      const slug = result.data?.product?.slug ?? initial?.slug;
      router.push(slug ? `/products/${slug}` : "/products");
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "保存失败", "info");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Link href={isEdit && initial ? `/products/${initial.slug}` : "/products"} className="inline-flex items-center gap-1.5 text-sm text-ink-500 transition hover:text-brand-600">
        <ArrowLeft className="h-4 w-4" /> 返回
      </Link>
      <h1 className="mt-6 text-3xl font-bold text-ink-900">{isEdit ? "编辑产品" : "发布 AI 产品"}</h1>
      <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-500">
        <Sparkles className="h-4 w-4 text-brand-600" />
        只需填写 3 项即可提交；截图、视频、核心功能等可在发布后继续补充。
      </p>

      <form onSubmit={submit} className="mt-8 space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <h2 className="text-lg font-bold text-ink-900">基础信息 <span className="text-xs font-normal text-ink-400">· 必填</span></h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-sm font-semibold text-ink-700">产品名称 <span className="text-rose-500">*</span></label>
              <input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} placeholder="例如：VoiceFlow 中文版" className={inputClass} />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-semibold text-ink-700">一句话简介 <span className="text-rose-500">*</span></label>
              <input value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} placeholder="用一句话说清楚产品做什么" className={inputClass} />
              <p className="mt-1 text-xs text-ink-400">{description.length} / 500</p>
            </div>
            <div>
              <label className="text-sm font-semibold text-ink-700">产品分类 <span className="text-rose-500">*</span></label>
              <select value={category} onChange={(event) => setCategory(event.target.value)} className={inputClass}>
                {Array.from(new Set([...categories, "AI 智能体", "AI 设计", "AI 数据分析", "AI 营销", "AI 编程", "AI 办公", "AI 写作", "AI 视频", "其他"])).map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-semibold text-ink-700">标签（逗号分隔，最多 8 个）</label>
              <input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="语音 AI, SaaS, 工作流" className={inputClass} />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-semibold text-ink-700">产品官网</label>
              <input value={websiteUrl} onChange={(event) => setWebsiteUrl(event.target.value)} type="url" placeholder="https://" className={inputClass} />
            </div>
          </div>
        </section>

        <details className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card" open={isEdit}>
          <summary className="cursor-pointer text-lg font-bold text-ink-900">产品素材与亮点 <span className="text-xs font-normal text-ink-400">· 选填，可稍后补充</span></summary>
          <div className="mt-5 grid gap-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <ImageUpload value={logoUrl} onChange={setLogoUrl} label="产品 Logo" hint="建议正方形" />
              <ImageUpload value={coverUrl} onChange={setCoverUrl} label="产品封面" hint="建议 16:9 横图" />
            </div>
            <MultiImageUpload value={screenshots} onChange={setScreenshots} label="产品截图（最多 6 张）" hint="详情页以画廊形式展示，单张不超过 5MB" />
            <div>
              <label className="text-sm font-semibold text-ink-700">演示视频链接</label>
              <input value={videoUrl} onChange={(event) => setVideoUrl(event.target.value)} type="url" placeholder="https://（B 站 / YouTube / 直接视频地址）" className={`${inputClass} mt-2`} />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="text-sm font-semibold text-ink-700">核心功能（每行一条）</label>
                <textarea value={features} onChange={(event) => setFeatures(event.target.value)} rows={5} placeholder={"语音转写\n多语种翻译\n团队协作"} className={`${textareaClass} mt-2`} />
              </div>
              <div>
                <label className="text-sm font-semibold text-ink-700">使用场景（每行一条）</label>
                <textarea value={useCases} onChange={(event) => setUseCases(event.target.value)} rows={5} placeholder={"会议纪要整理\n跨语言客户沟通"} className={`${textareaClass} mt-2`} />
              </div>
            </div>
          </div>
        </details>

        <details className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <summary className="cursor-pointer text-lg font-bold text-ink-900">详细介绍 <span className="text-xs font-normal text-ink-400">· 选填，支持 Markdown</span></summary>
          <div className="mt-5">
            <MarkdownEditor value={content} onChange={setContent} minHeight={260} />
          </div>
        </details>

        <div className="flex items-center justify-end gap-3">
          <Link href="/products" className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-ink-600 transition hover:border-brand-300">取消</Link>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {isEdit ? "保存修改" : "提交审核"}
          </button>
        </div>
      </form>
    </div>
  );
}
