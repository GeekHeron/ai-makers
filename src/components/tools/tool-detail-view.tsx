"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookmarkCheck,
  BookmarkPlus,
  CalendarClock,
  Check,
  ExternalLink,
  Globe2,
  Loader2,
  Minus,
  Sparkles,
  Star,
  Tag,
} from "lucide-react";
import type { AiToolDetail, ToolReview } from "@/types";
import { cn, formatCount } from "@/lib/utils";
import { useToast } from "@/components/ui/toast-provider";
import { UserAvatar } from "@/components/ui/user-avatar";
import { ShareButton } from "@/components/ui/share-button";
import { ReportButton } from "@/components/ui/report-button";

interface ToolDetailViewProps {
  tool: AiToolDetail;
  reviews: ToolReview[];
  similar: AiToolDetail[];
  configured: boolean;
  isLoggedIn: boolean;
}

function relativeTime(value: string): string {
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  return new Date(value).toLocaleDateString("zh-CN");
}

const pricingLabels: Record<string, string> = { free: "免费", freemium: "免费增值", paid: "付费" };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
      <h2 className="text-sm font-bold text-ink-900">{title}</h2>
      <div className="mt-3 text-sm leading-7 text-ink-600">{children}</div>
    </section>
  );
}

function Pending({ text }: { text: string }) {
  return <p className="rounded-lg border border-dashed border-slate-200 px-3 py-2 text-xs text-ink-400">{text}</p>;
}

export function ToolDetailView({ tool: initial, reviews: initialReviews, similar, configured, isLoggedIn }: ToolDetailViewProps) {
  const { toast } = useToast();
  const [tool, setTool] = useState(initial);
  const [reviews, setReviews] = useState(initialReviews);
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [faving, setFaving] = useState(false);

  async function toggleFavorite() {
    if (!configured) return toast("配置 Supabase 后可收藏工具", "info");
    if (!isLoggedIn) return toast("请先登录后再收藏", "info");
    setFaving(true);
    try {
      const response = await fetch(`/api/v1/tools/${tool.id}/favorite`, { method: "POST" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "操作失败");
      setTool((current) => ({ ...current, favorited_by_me: result.data.favorited, favorite_count: result.data.favoriteCount }));
      toast(result.message);
    } catch (error) {
      toast(error instanceof Error ? error.message : "操作失败", "info");
    } finally {
      setFaving(false);
    }
  }

  async function submitReview(event: React.FormEvent) {
    event.preventDefault();
    if (!configured) return toast("配置 Supabase 后可提交评价", "info");
    if (!isLoggedIn) return toast("请先登录后再评价", "info");
    if (content.trim().length < 2) return toast("评价至少 2 个字符", "info");
    setSubmitting(true);
    try {
      const response = await fetch(`/api/v1/tools/${tool.id}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, content: content.trim() }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "提交失败");
      setReviews((current) => [result.data.review, ...current.filter((item) => item.user_id !== result.data.review.user_id)]);
      setContent("");
      toast(result.message);
    } catch (error) {
      toast(error instanceof Error ? error.message : "提交失败", "info");
    } finally {
      setSubmitting(false);
    }
  }

  const useCases = tool.use_cases ?? [];
  const pros = tool.pros ?? [];
  const cons = tool.cons ?? [];
  const tags = tool.tags ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/tools" className="inline-flex items-center gap-1.5 text-sm text-ink-500 transition hover:text-brand-600">
          <ArrowLeft className="h-4 w-4" /> 返回工具导航
        </Link>
        <div className="flex items-center gap-2">
          <ShareButton title={tool.name} />
          <ReportButton targetType="tool" targetId={tool.id} isLoggedIn={isLoggedIn} compact />
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-brand-500 to-indigo-600 text-2xl font-bold text-white">
            {tool.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img loading="lazy" decoding="async" src={tool.logo_url} alt={tool.name} className="h-full w-full object-cover" />
            ) : (
              tool.name.slice(0, 1).toUpperCase()
            )}
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700">{tool.category?.name ?? "AI 工具"}</span>
              <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-ink-600">{pricingLabels[tool.pricing_type] ?? tool.pricing_type}</span>
              {tool.editor_pick ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700"><Sparkles className="h-3 w-3" /> 编辑精选</span>
              ) : null}
              {tool.status !== "approved" ? <span className="rounded-md bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700">审核中</span> : null}
            </div>
            <h1 className="mt-3 text-3xl font-bold text-ink-900">{tool.name}</h1>
            <p className="mt-3 text-sm leading-7 text-ink-600">{tool.description}</p>
            <div className="mt-5 flex flex-wrap items-center gap-4 text-sm">
              <span className="inline-flex items-center gap-1 text-amber-600">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {tool.review_count > 0 ? <><strong className="text-ink-800">{tool.rating.toFixed(1)}</strong> / 5.0（{tool.review_count} 条评价）</> : "暂无评分"}
              </span>
              <span className="text-ink-400">{formatCount(tool.favorite_count)} 人收藏</span>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={tool.website_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
                访问官网 <ExternalLink className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={toggleFavorite}
                disabled={faving}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-semibold transition disabled:opacity-50",
                  tool.favorited_by_me ? "border-brand-200 bg-brand-50 text-brand-700" : "border-slate-200 text-ink-600 hover:border-brand-300 hover:text-brand-700",
                )}
              >
                {faving ? <Loader2 className="h-4 w-4 animate-spin" /> : tool.favorited_by_me ? <BookmarkCheck className="h-4 w-4" /> : <BookmarkPlus className="h-4 w-4" />}
                {tool.favorited_by_me ? "已收藏" : "收藏工具"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {!configured ? (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
          当前展示示例数据。提交评价、收藏等互动功能需配置 Supabase 并执行 0001、0007 Migration 后启用。
        </div>
      ) : null}

      <Section title="工具信息">
        <dl className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-start gap-2">
            <Globe2 className="mt-1 h-4 w-4 shrink-0 text-ink-400" />
            <div className="min-w-0">
              <dt className="text-xs text-ink-400">官网地址</dt>
              <dd className="truncate"><a href={tool.website_url} target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:underline">{tool.website_url}</a></dd>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Tag className="mt-1 h-4 w-4 shrink-0 text-ink-400" />
            <div>
              <dt className="text-xs text-ink-400">定价模式</dt>
              <dd>{pricingLabels[tool.pricing_type] ?? tool.pricing_type}{tool.price_info ? ` · ${tool.price_info}` : " · 价格说明待补充"}</dd>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <CalendarClock className="mt-1 h-4 w-4 shrink-0 text-ink-400" />
            <div>
              <dt className="text-xs text-ink-400">最后更新</dt>
              <dd>{new Date(tool.updated_at).toLocaleDateString("zh-CN")}</dd>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Tag className="mt-1 h-4 w-4 shrink-0 text-ink-400" />
            <div>
              <dt className="text-xs text-ink-400">标签</dt>
              <dd>{tags.length > 0 ? tags.map((tag) => `#${tag}`).join(" ") : "暂无标签，需运营方补充"}</dd>
            </div>
          </div>
        </dl>
      </Section>

      <Section title="功能介绍">
        <p className="whitespace-pre-line">{tool.description}</p>
      </Section>

      <Section title="适用场景">
        {useCases.length > 0 ? (
          <ul className="grid gap-2 sm:grid-cols-2">
            {useCases.map((item) => <li key={item} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">{item}</li>)}
          </ul>
        ) : <Pending text="暂无官方适用场景说明，不做推测。可访问官网查看。" />}
      </Section>

      <Section title="优缺点">
        {pros.length > 0 || cons.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold text-emerald-700">优点</p>
              {pros.length > 0 ? <ul className="space-y-1.5">{pros.map((item) => <li key={item} className="flex gap-1.5 text-xs"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /> {item}</li>)}</ul> : <Pending text="暂无已录入优点" />}
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold text-rose-700">缺点</p>
              {cons.length > 0 ? <ul className="space-y-1.5">{cons.map((item) => <li key={item} className="flex gap-1.5 text-xs"><Minus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" /> {item}</li>)}</ul> : <Pending text="暂无已录入缺点" />}
            </div>
          </div>
        ) : <Pending text="暂无经核实的优缺点记录，评价区可参考真实用户反馈。" />}
      </Section>

      <Section title="使用教程">
        {tool.tutorial ? <p className="whitespace-pre-line">{tool.tutorial}</p> : <Pending text="暂无站内教程，建议查看官网文档。" />}
      </Section>

      <Section title={`用户评价（${reviews.length}）`}>
        <form onSubmit={submitReview} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
          <label className="text-xs font-semibold text-ink-700">你的评分</label>
          <div className="mt-2 flex gap-1">
            {[1, 2, 3, 4, 5].map((score) => (
              <button key={score} type="button" onClick={() => setRating(score)} aria-label={`${score} 分`} className="rounded-md p-0.5 transition hover:scale-110">
                <Star className={cn("h-6 w-6", score <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300")} />
              </button>
            ))}
          </div>
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="分享你的使用体验、优缺点或适用场景…"
            className="mt-3 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-brand-400"
          />
          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs text-ink-400">{content.length} / 1000 · 评价仅来自登录用户</span>
            <button type="submit" disabled={submitting} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50">
              {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} 提交评价
            </button>
          </div>
        </form>

        <div className="mt-4 space-y-3">
          {reviews.length > 0 ? reviews.map((review) => (
            <div key={review.id} className="rounded-xl border border-slate-100 bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <UserAvatar src={review.author?.avatar_url} name={review.author?.display_name} size="sm" className="h-7 w-7 text-xs" />
                  <span className="text-xs font-semibold text-ink-800">{review.author?.display_name ?? "匿名创客"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-0.5 text-amber-600">{Array.from({ length: review.rating }).map((_, index) => <Star key={index} className="h-3 w-3 fill-amber-400 text-amber-400" />)}</span>
                  <span className="text-[11px] text-ink-400">{relativeTime(review.created_at)}</span>
                </div>
              </div>
              <p className="mt-2 text-xs leading-6 text-ink-600">{review.content}</p>
            </div>
          )) : <Pending text="还没有评价，成为第一个评价者吧。" />}
        </div>
      </Section>

      <Section title="相关工具">
        {similar.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {similar.map((item) => (
              <Link key={item.id} href={`/tools/${item.slug}`} className="group flex items-center gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-brand-200 hover:bg-brand-50/40">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand-50 text-sm font-bold text-brand-700">
                  {item.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img loading="lazy" decoding="async" src={item.logo_url} alt="" className="h-full w-full object-cover" />
                  ) : item.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold text-ink-800 transition group-hover:text-brand-700">{item.name}</span>
                  <span className="block truncate text-[11px] text-ink-400">{item.category?.name ?? "AI 工具"} · {pricingLabels[item.pricing_type] ?? item.pricing_type}</span>
                </span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-ink-400" />
              </Link>
            ))}
          </div>
        ) : <Pending text="暂无同类工具推荐。" />}
      </Section>
    </div>
  );
}
