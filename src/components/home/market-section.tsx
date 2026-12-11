"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Clock3, Mail, Plus, Tag } from "lucide-react";
import { displayName, relativeDate, useHomeData } from "@/lib/hooks/use-home-data";
import { SectionHeading } from "@/components/ui/section-heading";
import { cn } from "@/lib/utils";

type Kind = "all" | "request" | "service";

export function MarketSection() {
  const { data, loading } = useHomeData();
  const [kind, setKind] = useState<Kind>("all");
  const [category, setCategory] = useState("");

  const items = useMemo(() => data?.market ?? [], [data]);
  const categories = useMemo(
    () => Array.from(new Set(items.map((item) => item.category).filter(Boolean))).sort(),
    [items],
  );
  const list = items.filter((item) =>
    (kind === "all" || item.kind === kind) && (!category || item.category === category),
  );

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14">
      <SectionHeading
        eyebrow="Business demand hall"
        title="AI 商业需求大厅"
        description="企业与个人发布的真实 AI 需求与服务机会：分类、技术方向、预算与状态一目了然。"
        href="/market"
        linkLabel="进入大厅"
      />

      <div className="mb-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1">
          {([
            { key: "all", label: "全部机会" },
            { key: "request", label: "商业需求" },
            { key: "service", label: "AI 服务" },
          ] as { key: Kind; label: string }[]).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setKind(tab.key)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                kind === tab.key ? "bg-brand-600 text-white" : "text-ink-500 hover:bg-slate-100 hover:text-brand-700",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="按需求分类筛选"
            className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs text-ink-700 outline-none focus:border-brand-400 sm:w-40"
          >
            <option value="">全部分类</option>
            {categories.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <Link href="/requests/create" className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-brand-600 px-3 text-xs font-semibold text-white transition hover:bg-brand-700">
            <Plus className="h-3.5 w-3.5" /> 发布需求
          </Link>
        </div>
      </div>

      {list.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {list.map((item) => {
            const person = displayName(item.kind === "request" ? item.requester : item.provider);
            const subject = encodeURIComponent(`${item.kind === "request" ? "需求合作意向" : "服务咨询"}：${item.title}`);
            return (
              <article key={`${item.kind}-${item.id}`} className="group flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn(
                    "rounded-md px-2 py-0.5 text-[11px] font-semibold",
                    item.kind === "request" ? "bg-brand-50 text-brand-700" : "bg-violet-50 text-violet-700",
                  )}>
                    {item.kind === "request" ? "商业需求" : "AI 服务"}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-ink-500">
                    {item.status === "approved" ? "开放中" : "审核中"}
                  </span>
                  <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-ink-400">
                    <Clock3 className="h-3 w-3" /> {relativeDate(item.created_at)}
                  </span>
                </div>

                <h3 className="mt-3 text-sm font-bold leading-6 text-ink-900 transition group-hover:text-brand-700">{item.title}</h3>
                <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-ink-500">{item.description}</p>

                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-slate-100 pt-3 text-[11px]">
                  <div className="flex items-center gap-1 text-ink-500"><Tag className="h-3 w-3 shrink-0 text-ink-400" /> 技术方向：{item.category}</div>
                  <div className="font-semibold text-brand-700">{item.kind === "request" ? (item.budget ?? "预算面议") : (item.price_info ?? "价格面议")}</div>
                  <div className="text-ink-500">{item.kind === "request" ? "需求方" : "服务商"}：{person}</div>
                  <div className="text-ink-400">状态：{item.status === "approved" ? "可申请" : "待审核"}</div>
                </dl>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/market/${item.id}`} className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1.5 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-100">
                    {item.kind === "request" ? "服务商申请" : "查看服务"} <ArrowRight className="h-3 w-3" />
                  </Link>
                  <a href={`mailto:geekjianfeng@gmail.com?subject=${subject}`} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700">
                    <Mail className="h-3 w-3" /> {item.kind === "request" ? "联系需求方" : "联系服务商"}
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-300 py-12 text-center text-sm text-ink-400">
          {loading ? "加载中…" : "当前筛选条件下暂无需求，欢迎发布第一条"}
        </p>
      )}
    </section>
  );
}
