"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BriefcaseBusiness, ChevronLeft, ChevronRight, FileText, Loader2, Search, Sparkles } from "lucide-react";
import type { MarketRequestDetail, Paginated, ServiceDetail } from "@/types";
import { cn } from "@/lib/utils";

interface MarketExplorerProps {
  view: "service" | "request";
  services: Paginated<ServiceDetail>;
  requests: Paginated<MarketRequestDetail>;
  serviceCategories: string[];
  requestCategories: string[];
  filters: { q?: string; category?: string; view?: string; page?: number };
  configured: boolean;
  isLoggedIn: boolean;
  basePath?: string;
}

export function MarketExplorer({
  view,
  services,
  requests,
  serviceCategories,
  requestCategories,
  filters,
  configured,
  isLoggedIn,
  basePath = "/market",
}: MarketExplorerProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [keyword, setKeyword] = useState(filters.q ?? "");
  const categories = view === "service" ? serviceCategories : requestCategories;
  const current = view === "service" ? services : requests;

  function navigate(patch: Record<string, string | number | undefined>) {
    const params = new URLSearchParams();
    const next = { q: filters.q, category: filters.category, view: filters.view, page: filters.page, ...patch };
    Object.entries(next).forEach(([key, value]) => {
      if (value !== undefined && value !== "" && value !== 1) params.set(key, String(value));
    });
    const query = params.toString();
    const href = view === "service" ? basePath : "/requests";
    startTransition(() => router.push(query ? `${href}?${query}` : href));
  }

  function switchView(next: "service" | "request") {
    if (next === view) return;
    // 切换视图时清空分类与页码，构建目标 URL。
    const params = new URLSearchParams();
    if (filters.q) params.set("q", filters.q);
    params.set("view", next);
    const query = params.toString();
    const href = next === "service" ? basePath : "/requests";
    startTransition(() => router.push(`${href}?${query}`));
  }

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    navigate({ q: keyword.trim() || undefined, page: 1 });
  }

  const publishHref = view === "service" ? "/market/create" : "/requests/create";

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">GEEKFORGE Market</p>
          <h1 className="mt-2 text-3xl font-bold text-ink-900">AI 商业市场</h1>
          <p className="mt-2 text-sm text-ink-500">AI 技术服务与商业需求的信息展示和撮合，连接供给与机会。</p>
        </div>
        <Link href={isLoggedIn ? publishHref : `/login?next=${encodeURIComponent(publishHref)}`} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
          {view === "service" ? "发布服务" : "发布需求"} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {!configured ? (
        <div className="mt-8 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>当前未配置 Supabase，列表展示示例数据，联系与发布不可用。配置环境变量并执行 Migration 后切换为真实数据。</p>
        </div>
      ) : null}

      <div className="mt-8 flex gap-2 border-b border-slate-200">
        <button type="button" onClick={() => switchView("service")} className={cn("inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition", view === "service" ? "border-brand-600 text-brand-700" : "border-transparent text-ink-500 hover:text-brand-600")}>
          <BriefcaseBusiness className="h-4 w-4" /> AI 服务 <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{services.total}</span>
        </button>
        <button type="button" onClick={() => switchView("request")} className={cn("inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition", view === "request" ? "border-brand-600 text-brand-700" : "border-transparent text-ink-500 hover:text-brand-600")}>
          <FileText className="h-4 w-4" /> 商业需求 <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{requests.total}</span>
        </button>
      </div>

      <div className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <form onSubmit={submitSearch} className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder={view === "service" ? "搜索服务标题或描述…" : "搜索需求标题或描述…"} aria-label="搜索市场内容" className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-brand-400 focus:bg-white" />
        </form>
        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={() => navigate({ category: undefined, page: 1 })} className={cn("rounded-full px-3 py-1.5 text-xs font-medium transition", !filters.category ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-500 hover:bg-brand-50")}>全部分类</button>
          {categories.map((category) => (
            <button key={category} type="button" onClick={() => navigate({ category, page: 1 })} className={cn("rounded-full px-3 py-1.5 text-xs font-medium transition", filters.category === category ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-500 hover:bg-brand-50")}>{category}</button>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between text-xs text-ink-400">
        <span>共 {current.total} 条{view === "service" ? "服务" : "需求"}</span>
        {pending ? <span className="inline-flex items-center gap-1.5 text-brand-600"><Loader2 className="h-3.5 w-3.5 animate-spin" /> 加载中…</span> : null}
      </div>

      {pending ? (
        <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => <div key={item} className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"><div className="h-5 w-1/2 rounded bg-slate-100" /><div className="mt-4 h-3 w-4/5 rounded bg-slate-100" /><div className="mt-2 h-3 w-3/5 rounded bg-slate-100" /></div>)}
        </div>
      ) : current.items.length > 0 ? (
        <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {view === "service"
            ? (current.items as ServiceDetail[]).map((service) => (
                <Link key={service.id} href={`/market/${service.id}`} className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift">
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">AI 服务</span>
                    <span className="rounded-md bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700">{service.category}</span>
                  </div>
                  <h2 className="mt-3 text-base font-bold text-ink-900 transition group-hover:text-brand-700">{service.title}</h2>
                  <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm leading-6 text-ink-500">{service.description}</p>
                  <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-ink-400">
                    <span className="truncate">{service.provider?.display_name ?? "服务商"}</span>
                    <span className="shrink-0 font-semibold text-brand-700">{service.price_info || "价格面议"}</span>
                  </div>
                </Link>
              ))
            : (current.items as MarketRequestDetail[]).map((request) => (
                <Link key={request.id} href={`/market/${request.id}`} className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift">
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700">商业需求</span>
                    <span className="rounded-md bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700">{request.category}</span>
                  </div>
                  <h2 className="mt-3 text-base font-bold text-ink-900 transition group-hover:text-brand-700">{request.title}</h2>
                  <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm leading-6 text-ink-500">{request.description}</p>
                  <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-ink-400">
                    <span className="truncate">{request.requester?.display_name ?? "需求方"}</span>
                    <span className="shrink-0 font-semibold text-amber-700">{request.budget || "预算面议"}</span>
                  </div>
                </Link>
              ))}
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 py-16 text-center">
          <Search className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-ink-700">没有找到匹配的内容</p>
          <p className="mt-1 text-xs text-ink-400">换个关键词或分类试试。</p>
        </div>
      )}

      {current.totalPages > 1 ? (
        <div className="mt-8 flex items-center justify-center gap-2">
          <button type="button" disabled={current.page <= 1 || pending} onClick={() => navigate({ page: current.page - 1 })} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-ink-600 transition hover:border-brand-300 disabled:opacity-40"><ChevronLeft className="h-3.5 w-3.5" /> 上一页</button>
          <span className="px-3 text-xs text-ink-500">第 {current.page} / {current.totalPages} 页</span>
          <button type="button" disabled={current.page >= current.totalPages || pending} onClick={() => navigate({ page: current.page + 1 })} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-ink-600 transition hover:border-brand-300 disabled:opacity-40">下一页 <ChevronRight className="h-3.5 w-3.5" /></button>
        </div>
      ) : null}
    </div>
  );
}
