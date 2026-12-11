"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronLeft, ChevronRight, Flame, Loader2, Search, Sparkles, UsersRound } from "lucide-react";
import type { Paginated, ProjectDetail } from "@/types";
import { cn, formatCount } from "@/lib/utils";
import { UserAvatar } from "@/components/ui/user-avatar";

interface ProjectExplorerProps {
  initial: Paginated<ProjectDetail>;
  industries: string[];
  filters: { q?: string; stage?: string; industry?: string; sort?: string; page?: number };
  configured: boolean;
  isLoggedIn: boolean;
}

const stageLabel: Record<string, string> = {
  idea: "想法阶段",
  prototype: "原型阶段",
  pilot: "试点/验证",
  growth: "增长期",
};

const stageOptions = [
  { value: "", label: "全部阶段" },
  { value: "idea", label: "想法阶段" },
  { value: "prototype", label: "原型阶段" },
  { value: "pilot", label: "试点/验证" },
  { value: "growth", label: "增长期" },
];

const sortOptions = [
  { value: "latest", label: "最新发布", icon: Sparkles },
  { value: "popular", label: "最多申请", icon: Flame },
] as const;

export function ProjectExplorer({ initial, industries, filters, configured, isLoggedIn }: ProjectExplorerProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [keyword, setKeyword] = useState(filters.q ?? "");

  function navigate(patch: Record<string, string | number | undefined>) {
    const params = new URLSearchParams();
    const next = { q: filters.q, stage: filters.stage, industry: filters.industry, sort: filters.sort, page: filters.page, ...patch };
    Object.entries(next).forEach(([key, value]) => {
      if (value !== undefined && value !== "" && value !== 1) params.set(key, String(value));
    });
    const query = params.toString();
    startTransition(() => router.push(query ? `/projects?${query}` : "/projects"));
  }

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    navigate({ q: keyword.trim() || undefined, page: 1 });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">GEEKFORGE Projects</p>
          <h1 className="mt-2 text-3xl font-bold text-ink-900">创业项目合作</h1>
          <p className="mt-2 text-sm text-ink-500">发布项目、匹配伙伴，让技术、产品与商业能力互补。</p>
        </div>
        <Link href={isLoggedIn ? "/projects/create" : "/login?next=/projects/create"} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
          发布项目 <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {!configured ? (
        <div className="mt-8 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>当前未配置 Supabase，列表展示示例数据，合作申请不可用。配置环境变量并执行 Migration 后切换为真实数据。</p>
        </div>
      ) : null}

      <div className="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="flex flex-col gap-3 sm:flex-row">
          <form onSubmit={submitSearch} className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索项目名称、描述或需要的角色…" aria-label="搜索项目" className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-brand-400 focus:bg-white" />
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
          {stageOptions.map((option) => (
            <button key={option.value} type="button" onClick={() => navigate({ stage: option.value || undefined, page: 1 })} className={cn("rounded-full px-3 py-1.5 text-xs font-medium transition", (filters.stage ?? "") === option.value ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-500 hover:bg-brand-50")}>{option.label}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={() => navigate({ industry: undefined, page: 1 })} className={cn("rounded-full px-3 py-1.5 text-xs font-medium transition", !filters.industry ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-500 hover:bg-brand-50")}>全部行业</button>
          {industries.map((industry) => (
            <button key={industry} type="button" onClick={() => navigate({ industry, page: 1 })} className={cn("rounded-full px-3 py-1.5 text-xs font-medium transition", filters.industry === industry ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-500 hover:bg-brand-50")}>{industry}</button>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between text-xs text-ink-400">
        <span>共 {initial.total} 个项目</span>
        {pending ? <span className="inline-flex items-center gap-1.5 text-brand-600"><Loader2 className="h-3.5 w-3.5 animate-spin" /> 加载中…</span> : null}
      </div>

      {pending ? (
        <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => <div key={item} className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"><div className="h-5 w-1/2 rounded bg-slate-100" /><div className="mt-4 h-3 w-4/5 rounded bg-slate-100" /><div className="mt-2 h-3 w-3/5 rounded bg-slate-100" /></div>)}
        </div>
      ) : initial.items.length > 0 ? (
        <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {initial.items.map((project) => (
            <Link key={project.id} href={`/projects/${project.id}`} className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-sky-50 px-2 py-1 text-[11px] font-semibold text-sky-700">{stageLabel[project.stage] ?? project.stage}</span>
                <span className="rounded-md bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700">{project.industry}</span>
                {project.status === "pending" ? <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-ink-500">审核中</span> : null}
              </div>
              <h2 className="mt-3 text-base font-bold text-ink-900 transition group-hover:text-brand-700">{project.title}</h2>
              <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm leading-6 text-ink-500">{project.description}</p>
              {project.roles.length > 0 ? <div className="mt-3 flex flex-wrap gap-1.5">{project.roles.slice(0, 4).map((role) => <span key={role} className="rounded bg-slate-50 px-1.5 py-0.5 text-[11px] text-ink-500"># {role}</span>)}</div> : null}
              <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-ink-400">
                <span className="flex items-center gap-2"><UserAvatar src={project.owner?.avatar_url} name={project.owner?.display_name} size="sm" />{project.owner?.display_name ?? "匿名创客"}</span>
                <span className="inline-flex items-center gap-1"><UsersRound className="h-3.5 w-3.5" /> {formatCount(project.applicant_count)} 人申请</span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 py-16 text-center">
          <Search className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-ink-700">没有找到匹配的项目</p>
          <p className="mt-1 text-xs text-ink-400">换个关键词、阶段或行业试试。</p>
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
