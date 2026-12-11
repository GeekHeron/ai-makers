"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Bookmark, ChevronLeft, ChevronRight, Flame, Heart, Loader2, Rocket, Search, Sparkles, Star } from "lucide-react";
import type { Paginated, ProductDetail } from "@/types";
import { cn, formatCount } from "@/lib/utils";

interface ProductExplorerProps {
  initial: Paginated<ProductDetail>;
  categories: string[];
  filters: { q?: string; category?: string; sort?: string; page?: number };
  configured: boolean;
  isLoggedIn: boolean;
}

const sortOptions = [
  { value: "latest", label: "最新发布", icon: Sparkles },
  { value: "popular", label: "热门排行", icon: Flame },
  { value: "featured", label: "精选产品", icon: Star },
] as const;

export function ProductExplorer({ initial, categories, filters, configured, isLoggedIn }: ProductExplorerProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [keyword, setKeyword] = useState(filters.q ?? "");

  function navigate(patch: Record<string, string | number | undefined>) {
    const params = new URLSearchParams();
    const next = { q: filters.q, category: filters.category, sort: filters.sort, page: filters.page, ...patch };
    Object.entries(next).forEach(([key, value]) => {
      if (value !== undefined && value !== "" && value !== 1) params.set(key, String(value));
    });
    const query = params.toString();
    startTransition(() => router.push(query ? `/products?${query}` : "/products"));
  }

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    navigate({ q: keyword.trim() || undefined, page: 1 });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">GEEKFORGE Products</p>
          <h1 className="mt-2 text-3xl font-bold text-ink-900">AI 产品发布</h1>
          <p className="mt-2 text-sm text-ink-500">展示社区创客正在打造的 AI 产品，获得早期用户反馈与曝光。</p>
        </div>
        <Link href={isLoggedIn ? "/products/create" : "/login?next=/products/create"} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
          发布产品 <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {!configured ? (
        <div className="mt-8 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
          <Rocket className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>当前未配置 Supabase，列表展示示例数据，点赞与评论不可用。配置环境变量并执行 Migration 后切换为真实数据。</p>
        </div>
      ) : null}

      <div className="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="flex flex-col gap-3 sm:flex-row">
          <form onSubmit={submitSearch} className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索产品名称或简介…" aria-label="搜索产品" className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-brand-400 focus:bg-white" />
          </form>
          <div className="flex flex-wrap gap-2">
            {sortOptions.map(({ value, label, icon: Icon }) => (
              <button key={value} type="button" onClick={() => navigate({ sort: value, page: 1 })} className={cn("inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition", (filters.sort ?? "latest") === value ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-500 hover:bg-brand-50 hover:text-brand-700")}>
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={() => navigate({ category: undefined, page: 1 })} className={cn("rounded-full px-3 py-1.5 text-xs font-medium transition", !filters.category ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-500 hover:bg-brand-50")}>全部分类</button>
          {categories.map((category) => (
            <button key={category} type="button" onClick={() => navigate({ category, page: 1 })} className={cn("rounded-full px-3 py-1.5 text-xs font-medium transition", filters.category === category ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-500 hover:bg-brand-50")}>{category}</button>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between text-xs text-ink-400">
        <span>共 {initial.total} 个产品</span>
        {pending ? <span className="inline-flex items-center gap-1.5 text-brand-600"><Loader2 className="h-3.5 w-3.5 animate-spin" /> 加载中…</span> : null}
      </div>

      {pending ? (
        <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => <div key={item} className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white"><div className="h-32 rounded-t-2xl bg-slate-100" /><div className="mt-4 h-5 w-1/2 rounded bg-slate-100 mx-5" /><div className="mt-3 h-3 w-4/5 rounded bg-slate-100 mx-5" /></div>)}
        </div>
      ) : initial.items.length > 0 ? (
        <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {initial.items.map((product, index) => (
            <Link key={product.id} href={`/products/${product.slug}`} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift">
              {filters.sort === "popular" ? (
                <span className="absolute left-3 top-3 z-10 flex h-6 w-6 items-center justify-center rounded-lg bg-brand-600 text-[11px] font-bold text-white shadow">
                  {index + 1 + (initial.page - 1) * initial.pageSize}
                </span>
              ) : null}
              <div className={cn("relative flex h-32 items-center justify-center bg-gradient-to-br", ["from-blue-600 via-indigo-600 to-violet-600", "from-cyan-500 via-blue-600 to-indigo-700", "from-sky-500 via-blue-600 to-purple-700", "from-indigo-500 via-blue-700 to-slate-900"][index % 4])}>
                {product.cover_url ? <img loading="lazy" decoding="async" src={product.cover_url} alt={product.name} className="h-full w-full object-cover" /> : <span className="text-4xl font-bold text-white/90">{product.name.slice(0, 1)}</span>}
                {product.is_featured ? <span className="absolute right-3 top-3 rounded-md bg-white/90 px-2 py-1 text-[11px] font-semibold text-brand-700">精选</span> : null}
              </div>
              <div className="p-5">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700">{product.category}</span>
                  {product.status === "pending" ? <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-ink-500">审核中</span> : null}
                </div>
                <h2 className="mt-3 text-base font-bold text-ink-900 transition group-hover:text-brand-700">{product.name}</h2>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-ink-500">{product.description}</p>
                {product.tags.length > 0 ? <div className="mt-3 flex flex-wrap gap-1.5">{product.tags.slice(0, 3).map((tag) => <span key={tag} className="rounded bg-slate-50 px-1.5 py-0.5 text-[11px] text-ink-400">#{tag}</span>)}</div> : null}
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-ink-400">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[10px] font-semibold text-brand-700">{(product.owner?.display_name ?? "创").slice(0, 1)}</span>
                    <span className="truncate">{product.owner?.display_name ?? "匿名创客"}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2.5">
                    <span className="inline-flex items-center gap-1"><Heart className="h-3.5 w-3.5" /> {formatCount(product.vote_count)}</span>
                    <span className="inline-flex items-center gap-1"><Bookmark className="h-3.5 w-3.5" /> {formatCount(product.favorite_count ?? 0)}</span>
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 py-16 text-center">
          <Search className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-ink-700">没有找到匹配的产品</p>
          <p className="mt-1 text-xs text-ink-400">换个关键词或分类试试。</p>
        </div>
      )}

      {initial.totalPages > 1 ? (
        <div className="mt-8 flex items-center justify-center gap-2">
          <button type="button" disabled={initial.page <= 1 || pending} onClick={() => navigate({ page: initial.page - 1 })} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-ink-600 transition hover:border-brand-300 disabled:opacity-40"><ChevronLeft className="h-3.5 w-3.5" /> 上一页</button>
          <span className="px-3 text-xs text-ink-500">第 {initial.page} / {initial.totalPages} 页</span>
          <button type="button" disabled={initial.page >= initial.totalPages || pending} onClick={() => navigate({ page: initial.page + 1 })} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-ink-600 transition hover:border-brand-300 disabled:opacity-40">下一页 <ChevronRight className="h-3.5 w-3.5" /></button>
        </div>
      ) : null}
    </div>
  );
}
