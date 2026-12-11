"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, Search, Sparkles } from "lucide-react";
import type { MarketItem, SearchItem } from "@/types";
import { aiTools, marketItems, posts, products, projects } from "@/lib/data/seed";
import { cn } from "@/lib/utils";

type Kind = "community" | "tools" | "products" | "projects" | "market" | "requests";

const config: Record<Kind, { title: string; description: string; phase: string }> = {
  community: { title: "AI 创业社区", description: "交流经验、分享实践、连接同频创客。", phase: "第四阶段" },
  tools: { title: "AI 工具导航", description: "按分类发现高质量中文 AI 工具。", phase: "第五阶段" },
  products: { title: "AI 产品发布", description: "展示社区创客正在打造的 AI 产品。", phase: "第五阶段" },
  projects: { title: "创业项目合作", description: "找到能力互补的创业伙伴。", phase: "第六阶段" },
  market: { title: "AI 商业市场", description: "AI 服务与商业需求的信息展示与撮合。", phase: "第六阶段" },
  requests: { title: "商业需求大厅", description: "发布或承接 AI 商业合作需求。", phase: "第六阶段" },
};

function toItems(kind: Kind): SearchItem[] {
  if (kind === "community") return posts.map((p) => ({ type: "帖子", title: p.title, description: p.excerpt, href: `/community/${p.id}`, category: p.category }));
  if (kind === "tools") return aiTools.map((t) => ({ type: "AI 工具", title: t.name, description: t.description, href: `/tools/${t.slug}`, category: t.category }));
  if (kind === "products") return products.map((p) => ({ type: "AI 产品", title: p.name, description: p.description, href: `/products/${p.slug}`, category: p.category }));
  if (kind === "projects") return projects.map((p) => ({ type: "创业项目", title: p.title, description: p.description, href: `/projects/${p.id}`, category: p.industry }));
  const items: MarketItem[] = kind === "requests" ? marketItems.filter((m) => m.type === "需求") : marketItems;
  return items.map((m) => ({
    type: m.type === "服务" ? "商业服务" : "商业需求",
    title: m.title,
    description: m.description,
    href: `/market/${m.id}`,
    category: m.category,
  }));
}

export function ModuleListing({ kind }: { kind: Kind }) {
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("全部");
  const info = config[kind];
  const items = toItems(kind);
  const categories = ["全部", ...Array.from(new Set(items.map((item) => item.category)))];

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return items.filter(
      (item) =>
        (category === "全部" || item.category === category) &&
        (!q || `${item.title} ${item.description}`.toLowerCase().includes(q)),
    );
  }, [keyword, category, items]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">GEEKFORGE Module</p>
          <h1 className="mt-2 text-3xl font-bold text-ink-900">{info.title}</h1>
          <p className="mt-2 text-sm text-ink-500">{info.description}</p>
        </div>
        <Link href={`/${kind}/create`} className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
          发布内容
        </Link>
      </div>

      <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="搜索标题或描述…"
            aria-label="模块内搜索"
            className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-brand-400 focus:bg-white"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.slice(0, 8).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium transition",
                category === item ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-500 hover:bg-brand-50 hover:text-brand-700",
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <Link key={`${item.type}-${item.title}`} href={item.href} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift">
            <div className="flex items-center justify-between">
              <span className="rounded-md bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700">{item.category}</span>
              <ArrowUpRight className="h-4 w-4 text-ink-400 transition group-hover:text-brand-600" />
            </div>
            <h2 className="mt-3 text-base font-bold text-ink-900 transition group-hover:text-brand-700">{item.title}</h2>
            <p className="mt-2 line-clamp-3 text-sm leading-6 text-ink-500">{item.description}</p>
            <p className="mt-4 text-xs text-ink-400">{item.type} · 查看详情 →</p>
          </Link>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 py-16 text-center">
          <Search className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-ink-700">没有匹配内容</p>
          <p className="mt-1 text-xs text-ink-400">调整关键词或分类试试。</p>
        </div>
      ) : null}

      <div className="mt-8 flex items-start gap-3 rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-3 text-xs leading-5 text-brand-900">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
        <p>
          当前列表为可交互的示例数据预览，用于验证页面与搜索交互。数据库写入、审核流与真实数据接入计划在 {info.phase} 实现，完成后本站不会用静态界面冒充已上线功能。
        </p>
      </div>
    </div>
  );
}

export type { Kind as ModuleKind };
