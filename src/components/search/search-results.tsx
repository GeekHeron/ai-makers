"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Search, SlidersHorizontal } from "lucide-react";
import type { SearchItem } from "@/types";
import { cn } from "@/lib/utils";

const typeFilters = ["全部", "帖子", "AI 工具", "AI 产品", "创业项目", "商业服务", "商业需求"] as const;

function Highlight({ text, keyword }: { text: string; keyword: string }) {
  if (!keyword) return <>{text}</>;
  const index = text.toLowerCase().indexOf(keyword.toLowerCase());
  if (index === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <mark className="rounded bg-amber-100 px-0.5 text-amber-900">{text.slice(index, index + keyword.length)}</mark>
      {text.slice(index + keyword.length)}
    </>
  );
}

export function SearchResults() {
  const router = useRouter();
  const params = useSearchParams();
  const initialQuery = params.get("q") ?? "";
  const [keyword, setKeyword] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const [items, setItems] = useState<SearchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeType, setActiveType] = useState<string>("全部");
  const [sort, setSort] = useState("relevance");

  useEffect(() => {
    setKeyword(initialQuery);
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/v1/search?q=${encodeURIComponent(query)}`, { cache: "no-store" })
      .then((response) => response.json())
      .then((result: { success?: boolean; data?: { items?: SearchItem[] } }) => {
        if (active) setItems(result.success && result.data?.items ? result.data.items : []);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query]);

  const results = useMemo(() => {
    let list = items.filter((item) => activeType === "全部" || item.type === activeType);
    if (sort === "title") list = [...list].sort((a, b) => a.title.localeCompare(b.title, "zh-CN"));
    return list;
  }, [items, activeType, sort]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const next = keyword.trim();
    router.replace(`/search?q=${encodeURIComponent(next)}`);
    setQuery(next);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-ink-900">全站搜索</h1>
      <p className="mt-2 text-sm text-ink-500">在社区帖子、AI 工具、产品、项目与商业机会中查找你需要的内容。</p>

      <form onSubmit={submit} className="mt-6 flex gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-card">
        <Search className="ml-2 h-5 w-5 shrink-0 self-center text-ink-400" />
        <input
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="输入关键词，例如：智能体、独立开发、RAG"
          aria-label="搜索关键词"
          className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none"
        />
        <button type="submit" className="rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white transition hover:bg-brand-700">搜索</button>
      </form>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <SlidersHorizontal className="h-4 w-4 text-ink-400" />
        {typeFilters.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setActiveType(type)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition",
              activeType === type ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 text-ink-500 hover:border-brand-300 hover:text-brand-700",
            )}
          >
            {type}
          </button>
        ))}
        <select
          value={sort}
          onChange={(event) => setSort(event.target.value)}
          aria-label="排序方式"
          className="ml-auto rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-ink-600 outline-none"
        >
          <option value="relevance">相关度排序</option>
          <option value="title">标题排序</option>
        </select>
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="border-b border-slate-100 px-5 py-3 text-xs text-ink-400">
          {loading ? "搜索中…" : <>共找到 <span className="font-semibold text-brand-700">{results.length}</span> 条结果</>}
          {query ? <> · 关键词「{query}」</> : null}
        </div>
        {!loading && results.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <Search className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-4 text-sm font-medium text-ink-700">没有找到匹配内容</p>
            <p className="mt-1 text-xs text-ink-400">试试更短的关键词，或切换内容类型。</p>
          </div>
        ) : (
          <ul>
            {results.map((item) => (
              <li key={`${item.type}-${item.href}`} className="border-b border-slate-100 last:border-0">
                <Link href={item.href} className="group flex items-start justify-between gap-4 px-5 py-4 transition hover:bg-brand-50/40">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700">{item.type}</span>
                      <span className="text-[11px] text-ink-400">{item.category}</span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-ink-900 transition group-hover:text-brand-700">
                      <Highlight text={item.title} keyword={query} />
                    </p>
                    {item.description ? (
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-ink-500">
                        <Highlight text={item.description} keyword={query} />
                      </p>
                    ) : null}
                  </div>
                  <ArrowRight className="mt-2 h-4 w-4 shrink-0 text-ink-400 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
