"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, Flame, Search, Sparkles, Star } from "lucide-react";
import { formatNumber, useHomeData } from "@/lib/hooks/use-home-data";
import { SectionHeading } from "@/components/ui/section-heading";
import { cn } from "@/lib/utils";

type Mode = "hot" | "latest" | "free" | "editors";

const tabs: { key: Mode; label: string }[] = [
  { key: "hot", label: "热门推荐" },
  { key: "latest", label: "最新收录" },
  { key: "free", label: "免费工具" },
  { key: "editors", label: "编辑精选" },
];

function priceLabel(tool: { pricing_type: string; price_info: string | null }): string {
  if (tool.price_info) return tool.price_info;
  const map: Record<string, string> = { free: "免费", freemium: "免费增值", paid: "付费", subscription: "订阅制" };
  return map[tool.pricing_type] ?? "价格未知";
}

export function ToolsSection() {
  const { data, loading } = useHomeData();
  const [mode, setMode] = useState<Mode>("hot");
  const [category, setCategory] = useState("全部");
  const [query, setQuery] = useState("");

  const categories = useMemo(() => ["全部", ...(data?.categories.tools ?? [])], [data]);
  const tools = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    let list = data?.tools ?? [];
    if (category !== "全部") list = list.filter((tool) => tool.category?.name === category);
    if (keyword) list = list.filter((tool) => `${tool.name} ${tool.description}`.toLowerCase().includes(keyword));
    if (mode === "free") list = list.filter((tool) => tool.pricing_type === "free" || tool.pricing_type === "freemium");
    if (mode === "editors") list = list.filter((tool) => tool.editor_pick === true);
    return [...list].sort((a, b) => {
      if (mode === "latest") return b.created_at.localeCompare(a.created_at);
      return b.favorite_count - a.favorite_count;
    });
  }, [data, category, query, mode]);

  return (
    <section className="border-y border-slate-200/70 bg-slate-50/70">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14">
        <SectionHeading
          eyebrow="Curated AI tools"
          title="AI 工具精选"
          description="从真实收录中快速筛选：按分类、价格与热度找到值得用的工具。"
          href="/tools"
          linkLabel="查看全部"
        />

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setMode(tab.key)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                    mode === tab.key ? "bg-brand-600 text-white" : "text-ink-500 hover:bg-slate-100 hover:text-brand-700",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <label className="relative block sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索工具名称或用途"
                aria-label="搜索 AI 工具"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-brand-400 focus:bg-white"
              />
            </label>
          </div>
          {categories.length > 1 ? (
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                    category === item ? "border-brand-200 bg-brand-50 text-brand-700" : "border-slate-200 text-ink-500 hover:border-brand-200 hover:text-brand-700",
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {tools.length > 0 ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {tools.map((tool) => (
              <article key={tool.id} className="group flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-card transition hover:border-brand-200 hover:shadow-lift">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand-50 text-base font-bold text-brand-700">
                    {tool.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img loading="lazy" decoding="async" src={tool.logo_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      tool.name.slice(0, 1).toUpperCase()
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-sm font-bold text-ink-900">{tool.name}</h3>
                      {tool.editor_pick ? (
                        <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                          <Sparkles className="h-2.5 w-2.5" /> 精选
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-ink-400">{tool.category?.name ?? "未分类"}</p>
                  </div>
                  <a
                    href={tool.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`访问 ${tool.name} 官网`}
                    className="text-ink-400 transition hover:text-brand-600"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>
                <p className="mt-3 line-clamp-2 text-xs leading-5 text-ink-500">{tool.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 pt-3 text-[11px] text-ink-500">
                  <span className="rounded bg-brand-50 px-1.5 py-0.5 font-semibold text-brand-700">{priceLabel(tool)}</span>
                  <span className="inline-flex items-center gap-1"><Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {tool.rating.toFixed(1)}</span>
                  <span className="inline-flex items-center gap-1"><Flame className="h-3 w-3" /> {formatNumber(tool.favorite_count)}</span>
                  <Link href={`/tools/${tool.slug}`} className="ml-auto font-semibold text-brand-600 transition hover:text-brand-700">
                    详情 →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-slate-300 py-12 text-center text-sm text-ink-400">
            {loading
              ? "加载中…"
              : mode === "editors"
                ? "编辑精选数据待补充：执行 0007 迁移并由运营方标记后显示"
                : "当前筛选条件下暂无工具，换个条件试试"}
          </p>
        )}
      </div>
    </section>
  );
}
