"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flame,
  Loader2,
  Search,
  Sparkles,
  Star,
  Wrench,
} from "lucide-react";
import type { AiToolDetail, Paginated, ToolCategoryRef } from "@/types";
import { cn, formatCount } from "@/lib/utils";

interface ToolExplorerProps {
  initial: Paginated<AiToolDetail>;
  categories: ToolCategoryRef[];
  filters: {
    q?: string;
    category?: string;
    tag?: string;
    editor_pick?: boolean;
    pricing?: string;
    sort?: string;
    page?: number;
  };
  availableTags: string[];
  configured: boolean;
}

const sortOptions = [
  { value: "latest", label: "最新收录", icon: Wrench },
  { value: "popular", label: "热门排行", icon: Flame },
  { value: "rating", label: "评分最高", icon: Star },
  { value: "editor", label: "编辑精选", icon: Sparkles },
] as const;

const pricingLabels: Record<string, string> = {
  free: "免费",
  freemium: "免费增值",
  paid: "付费",
};

function ToolLogo({ tool }: { tool: AiToolDetail }) {
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-50 text-lg font-bold text-brand-700">
      {tool.logo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img loading="lazy" decoding="async" src={tool.logo_url} alt={tool.name} className="h-full w-full object-cover" />
      ) : (
        tool.name.slice(0, 1).toUpperCase()
      )}
    </span>
  );
}

export function ToolExplorer({ initial, categories, filters, availableTags, configured }: ToolExplorerProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [keyword, setKeyword] = useState(filters.q ?? "");

  function navigate(patch: Record<string, string | number | undefined>) {
    const params = new URLSearchParams();
    const next: Record<string, string | number | undefined> = {
      q: filters.q,
      category: filters.category,
      tag: filters.tag,
      editor_pick: filters.editor_pick ? "true" : undefined,
      pricing: filters.pricing,
      sort: filters.sort,
      page: filters.page,
      ...patch,
    };
    Object.entries(next).forEach(([key, value]) => {
      if (value !== undefined && value !== "" && value !== 1) params.set(key, String(value));
    });
    const query = params.toString();
    startTransition(() => router.push(query ? `/tools?${query}` : "/tools"));
  }

  function selectSort(value: string) {
    navigate({ sort: value, editor_pick: value === "editor" ? "true" : undefined, page: 1 });
  }

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    navigate({ q: keyword.trim() || undefined, page: 1 });
  }

  const roots = categories.filter((category) => !category.parent_id);
  const rootCategories = roots.length > 0 ? roots : categories;
  const childrenByParent = new Map<string, ToolCategoryRef[]>();
  categories.filter((category) => category.parent_id).forEach((category) => {
    const list = childrenByParent.get(category.parent_id ?? "") ?? [];
    list.push(category);
    childrenByParent.set(category.parent_id ?? "", list);
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">GEEKFORGE Tools</p>
          <h1 className="mt-2 text-3xl font-bold text-ink-900">AI 工具导航</h1>
          <p className="mt-2 text-sm text-ink-500">搜索、分类、标签、价格与排序自由组合；评分与价格仅展示数据库真实记录。</p>
        </div>
        <Link href={configured ? "/tools/submit" : "/login?next=/tools/submit"} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
          提交工具 <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {!configured ? (
        <div className="mt-8 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
          <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>当前未配置 Supabase，列表展示示例数据，收藏与评价不可用。配置环境变量并执行 0001、0007 Migration 后切换为真实数据。</p>
        </div>
      ) : null}

      <div className="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="flex flex-col gap-3 lg:flex-row">
          <form onSubmit={submitSearch} className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="搜索工具名称或介绍…"
              aria-label="搜索工具"
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-brand-400 focus:bg-white"
            />
          </form>
          <div className="flex flex-wrap gap-2">
            {sortOptions.map(({ value, label, icon: Icon }) => {
              const active = (filters.sort ?? "latest") === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => selectSort(value)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition",
                    active ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-500 hover:bg-brand-50 hover:text-brand-700",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 border-t border-slate-100 pt-4">
          <p className="text-xs font-semibold text-ink-700">多级分类</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => navigate({ category: undefined, page: 1 })} className={cn("rounded-full px-3 py-1.5 text-xs transition", !filters.category ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-500 hover:bg-brand-50")}>全部分类</button>
            {rootCategories.map((category) => {
              const children = childrenByParent.get(category.id) ?? [];
              return (
                <div key={category.id} className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => navigate({ category: category.slug, page: 1 })}
                    className={cn("rounded-full px-3 py-1.5 text-xs transition", filters.category === category.slug ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-600 hover:bg-brand-50")}
                  >
                    {category.name}
                  </button>
                  {children.map((child) => (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() => navigate({ category: child.slug, page: 1 })}
                      className={cn("rounded-full border px-2.5 py-1 text-[11px] transition", filters.category === child.slug ? "border-brand-200 bg-brand-50 font-semibold text-brand-700" : "border-slate-200 text-ink-400 hover:border-brand-200 hover:text-brand-700")}
                    >
                      {child.name}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <p className="text-xs font-semibold text-ink-700">标签筛选</p>
          {availableTags.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button type="button" onClick={() => navigate({ tag: undefined, page: 1 })} className={cn("rounded-md px-2 py-1 text-[11px] transition", !filters.tag ? "bg-brand-50 font-semibold text-brand-700" : "text-ink-400 hover:text-brand-700")}>全部标签</button>
              {availableTags.map((tag) => (
                <button key={tag} type="button" onClick={() => navigate({ tag, page: 1 })} className={cn("rounded-md px-2 py-1 text-[11px] transition", filters.tag === tag ? "bg-brand-50 font-semibold text-brand-700" : "text-ink-500 hover:text-brand-700")}>#{tag}</button>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-[11px] text-ink-400">暂无标签数据。执行 0007 迁移并由运营方填写后显示。</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <span className="text-xs text-ink-400">免费 / 付费：</span>
          {[{ value: undefined, label: "不限" }, { value: "free", label: "免费" }, { value: "freemium", label: "免费增值" }, { value: "paid", label: "付费" }].map((option) => (
            <button key={option.label} type="button" onClick={() => navigate({ pricing: option.value, page: 1 })} className={cn("rounded-md px-2.5 py-1 text-xs transition", filters.pricing === option.value ? "bg-brand-50 font-semibold text-brand-700" : "text-ink-400 hover:text-brand-700")}>
              {option.label}
            </button>
          ))}
          {filters.editor_pick ? (
            <button type="button" onClick={() => navigate({ editor_pick: undefined, sort: "latest", page: 1 })} className="ml-auto rounded-md border border-brand-200 px-2.5 py-1 text-[11px] font-semibold text-brand-700">
              清除编辑精选筛选
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between text-xs text-ink-400">
        <span>共 {initial.total} 个工具{filters.tag ? ` · 标签 #${filters.tag}` : ""}</span>
        {pending ? <span className="inline-flex items-center gap-1.5 text-brand-600"><Loader2 className="h-3.5 w-3.5 animate-spin" /> 加载中…</span> : null}
      </div>

      {pending ? (
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white p-5">
              <div className="h-11 w-11 rounded-xl bg-slate-100" />
              <div className="mt-4 h-5 w-1/2 rounded bg-slate-100" />
              <div className="mt-3 h-3 w-full rounded bg-slate-100" />
              <div className="mt-2 h-3 w-2/3 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : initial.items.length > 0 ? (
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {initial.items.map((tool, index) => (
            <div key={tool.id} className="group relative flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift">
              {filters.sort === "popular" ? (
                <span className="absolute -left-2 -top-2 flex h-6 w-6 items-center justify-center rounded-lg bg-brand-600 text-[11px] font-bold text-white">{index + 1 + (initial.page - 1) * initial.pageSize}</span>
              ) : null}
              <div className="flex items-start justify-between gap-2">
                <ToolLogo tool={tool} />
                <div className="flex flex-wrap items-center justify-end gap-1.5">
                  {tool.editor_pick ? (
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700"><Sparkles className="h-3 w-3" /> 编辑精选</span>
                  ) : null}
                  <span className="rounded-md bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700">{pricingLabels[tool.pricing_type] ?? tool.pricing_type}</span>
                </div>
              </div>
              <Link href={`/tools/${tool.slug}`} className="mt-4 text-base font-bold text-ink-900 transition group-hover:text-brand-700">{tool.name}</Link>
              <p className="mt-2 line-clamp-2 flex-1 text-sm leading-6 text-ink-500">{tool.description}</p>
              {tool.tags && tool.tags.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1">
                  {tool.tags.slice(0, 3).map((tag) => <span key={tag} className="rounded bg-slate-50 px-1.5 py-0.5 text-[10px] text-ink-500">#{tag}</span>)}
                </div>
              ) : null}
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-400">
                <span className="rounded bg-slate-50 px-2 py-0.5">{tool.category?.name ?? "AI 工具"}</span>
                <span className="inline-flex items-center gap-1 text-amber-600">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {tool.review_count > 0 ? `${tool.rating.toFixed(1)}（${tool.review_count}）` : "暂无评分"}
                </span>
                <span className="inline-flex items-center gap-1"><Bookmark className="h-3.5 w-3.5" /> {formatCount(tool.favorite_count)}</span>
                <span>更新于 {new Date(tool.updated_at).toLocaleDateString("zh-CN")}</span>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <Link href={`/tools/${tool.slug}`} className="text-xs font-semibold text-brand-600 transition hover:text-brand-700">查看详情 →</Link>
                <a href={tool.website_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-ink-400 transition hover:text-brand-600">
                  官网 <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 py-16 text-center">
          <Search className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-ink-700">没有找到匹配的工具</p>
          <p className="mt-1 text-xs text-ink-400">换个关键词，或清除分类、标签与价格筛选试试。</p>
        </div>
      )}

      {initial.totalPages > 1 ? (
        <div className="mt-8 flex items-center justify-center gap-2">
          <button type="button" disabled={initial.page <= 1 || pending} onClick={() => navigate({ page: initial.page - 1 })} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-ink-600 transition hover:border-brand-300 disabled:opacity-40">
            <ChevronLeft className="h-3.5 w-3.5" /> 上一页
          </button>
          <span className="px-3 text-xs text-ink-500">第 {initial.page} / {initial.totalPages} 页</span>
          <button type="button" disabled={initial.page >= initial.totalPages || pending} onClick={() => navigate({ page: initial.page + 1 })} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-ink-600 transition hover:border-brand-300 disabled:opacity-40">
            下一页 <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
