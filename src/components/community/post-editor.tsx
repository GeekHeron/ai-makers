"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Save, Send } from "lucide-react";
import dynamic from "next/dynamic";
const MarkdownEditor = dynamic(
  () => import("@/components/community/markdown-editor").then((module) => module.MarkdownEditor),
  { ssr: false, loading: () => <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-slate-50" /> },
);
import { useToast } from "@/components/ui/toast-provider";
import type { CommunityPost, PostCategoryRef } from "@/types";
import { cn } from "@/lib/utils";

interface PostEditorProps {
  categories: PostCategoryRef[];
  tags: PostCategoryRef[];
  initial?: CommunityPost | null;
}

const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-ink-900 outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-50";

export function PostEditor({ categories, tags, initial }: PostEditorProps) {
  const router = useRouter();
  const { toast } = useToast();
  const isEdit = Boolean(initial);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [excerpt, setExcerpt] = useState(initial?.excerpt ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [categoryId, setCategoryId] = useState(initial?.category?.id ?? "");
  const [tagIds, setTagIds] = useState<string[]>(initial?.tags.map((tag) => tag.id) ?? []);
  const [coverUrl, setCoverUrl] = useState(initial?.cover_url ?? "");
  const [saving, setSaving] = useState(false);

  function toggleTag(id: string) {
    setTagIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id].slice(0, 5)));
  }

  async function submit(event: React.FormEvent, draft = false) {
    event.preventDefault();
    if (title.trim().length < 4) {
      toast("标题至少 4 个字符", "info");
      return;
    }
    if (content.trim().length < 10 && !draft) {
      toast("正文至少 10 个字符", "info");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim() || "未命名草稿",
        content: content.trim() || "草稿内容待补充。",
        excerpt: excerpt.trim() || null,
        cover_url: coverUrl.trim() || null,
        category_id: categoryId || null,
        tag_ids: tagIds,
      };
      const response = await fetch(isEdit ? `/api/v1/posts/${initial?.id}` : "/api/v1/posts", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as {
        success: boolean;
        data?: { post?: { id: string } };
        message?: string;
        error?: { message: string };
      };
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? result.message ?? "保存失败");

      toast(isEdit ? "修改已提交" : "发布成功，已进入审核队列");
      router.push(`/community/${result.data?.post?.id ?? initial?.id}`);
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "保存失败", "info");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-700">标题 <span className="text-rose-500">*</span></span>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={200}
            placeholder="用一句话讲清你的主题"
            className={cn(inputClass, "h-12 text-base font-medium")}
          />
        </label>

        <label className="mt-5 block">
          <span className="mb-1.5 block text-sm font-medium text-ink-700">摘要</span>
          <input
            value={excerpt}
            onChange={(event) => setExcerpt(event.target.value)}
            maxLength={300}
            placeholder="一句话概括，会展示在列表和分享卡片中；留空则自动截取"
            className={inputClass}
          />
        </label>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-700">分类</span>
            <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className={inputClass}>
              <option value="">不指定分类</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-700">封面图 URL（可选）</span>
            <input
              value={coverUrl}
              onChange={(event) => setCoverUrl(event.target.value)}
              placeholder="https://…"
              className={inputClass}
            />
          </label>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-medium text-ink-700">标签</span>
            <span className="text-xs text-ink-400">已选 {tagIds.length}/5</span>
          </div>
          {tags.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.id)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-medium transition",
                    tagIds.includes(tag.id)
                      ? "border-brand-500 bg-brand-50 text-brand-700"
                      : "border-slate-200 bg-white text-ink-500 hover:border-brand-300 hover:text-brand-700",
                  )}
                >
                  {tag.name}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-ink-400">尚未配置标签字典，可先不选择。</p>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink-900">正文 <span className="text-rose-500">*</span></h2>
          <span className="text-xs text-ink-400">支持 Markdown · 图片最大 5MB</span>
        </div>
        <MarkdownEditor value={content} onChange={setContent} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50/50 px-5 py-4">
        <p className="text-xs leading-5 text-brand-900">
          发布后进入审核队列，通过后公开展示。内容修改将重新审核；请勿发布违法违规或侵犯他人权益的内容。
        </p>
        <div className="flex items-center gap-3">
          <Link href="/community" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-600 transition hover:border-brand-300 hover:text-brand-700">
            返回社区
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : isEdit ? <Save className="h-4 w-4" /> : <Send className="h-4 w-4" />}
            {isEdit ? "保存修改" : "提交发布"}
          </button>
        </div>
      </div>
    </form>
  );
}
