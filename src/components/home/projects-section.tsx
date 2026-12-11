"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Plus, UsersRound, Wallet } from "lucide-react";
import { displayName, useHomeData } from "@/lib/hooks/use-home-data";
import { UserAvatar } from "@/components/ui/user-avatar";
import { SectionHeading } from "@/components/ui/section-heading";

const stageLabels: Record<string, string> = {
  idea: "构想阶段", prototype: "原型阶段", pilot: "试点阶段", growth: "增长阶段",
};

function unique(values: (string | null | undefined)[]): string[] {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value)))).sort();
}

export function ProjectsSection() {
  const { data, loading } = useHomeData();
  const projects = useMemo(() => data?.projects ?? [], [data]);
  const [industry, setIndustry] = useState("");
  const [cooperation, setCooperation] = useState("");
  const [stage, setStage] = useState("");

  const industries = useMemo(() => unique([...(data?.categories.projects ?? []), ...projects.map((item) => item.industry)]), [data, projects]);
  const cooperations = useMemo(() => unique(projects.map((item) => item.cooperation_type)), [projects]);
  const stages = useMemo(() => unique(projects.map((item) => item.stage)), [projects]);

  const list = projects.filter((project) =>
    (!industry || project.industry === industry) &&
    (!cooperation || project.cooperation_type === cooperation) &&
    (!stage || project.stage === stage),
  );

  return (
    <section className="border-y border-slate-200/70 bg-slate-50/70">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14">
        <SectionHeading
          eyebrow="Build together"
          title="创业项目合作"
          description="真实项目、明确角色与合作方式，找到能力互补的创业伙伴。"
          href="/projects"
          linkLabel="查看全部"
        />

        <div className="mb-4 grid gap-2 sm:grid-cols-4">
          <select value={industry} onChange={(event) => setIndustry(event.target.value)} aria-label="按项目分类筛选" className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs text-ink-700 outline-none focus:border-brand-400">
            <option value="">全部分类</option>
            {industries.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select value={cooperation} onChange={(event) => setCooperation(event.target.value)} aria-label="按合作方式筛选" className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs text-ink-700 outline-none focus:border-brand-400">
            <option value="">全部合作方式</option>
            {cooperations.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select value={stage} onChange={(event) => setStage(event.target.value)} aria-label="按项目状态筛选" className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs text-ink-700 outline-none focus:border-brand-400">
            <option value="">全部项目状态</option>
            {stages.map((item) => <option key={item} value={item}>{stageLabels[item] ?? item}</option>)}
          </select>
          <Link href="/projects/create" className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3 text-xs font-semibold text-white transition hover:bg-brand-700">
            <Plus className="h-3.5 w-3.5" /> 发布项目
          </Link>
        </div>

        {list.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {list.map((project) => (
              <article key={project.id} className="group flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">{project.industry}</span>
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">{stageLabels[project.stage] ?? project.stage}</span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-ink-500">{project.status === "approved" ? "已审核" : "审核中"}</span>
                </div>
                <h3 className="mt-3 text-sm font-bold leading-6 text-ink-900 transition group-hover:text-brand-700">{project.title}</h3>
                <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-ink-500">{project.description}</p>
                {project.roles.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {project.roles.slice(0, 5).map((role) => (
                      <span key={role} className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] text-ink-500">{role}</span>
                    ))}
                  </div>
                ) : null}
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 pt-3 text-[11px] text-ink-500">
                  {project.cooperation_type ? <span className="inline-flex items-center gap-1"><UsersRound className="h-3 w-3" /> {project.cooperation_type}</span> : null}
                  {project.budget ? <span className="inline-flex items-center gap-1"><Wallet className="h-3 w-3" /> {project.budget}</span> : null}
                  <span className="inline-flex min-w-0 items-center gap-1">
                    <UserAvatar src={project.owner?.avatar_url} name={displayName(project.owner)} size="sm" className="h-4 w-4 text-[9px]" />
                    <span className="truncate">{displayName(project.owner)}</span>
                  </span>
                  <span>{project.applicant_count} 人申请</span>
                </div>
                <Link href={`/projects/${project.id}`} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 transition hover:text-brand-700">
                  联系发起人 · 申请合作 <ArrowRight className="h-3 w-3" />
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-300 py-12 text-center text-sm text-ink-400">
            {loading ? "加载中…" : "当前筛选条件下暂无项目，欢迎发布第一个"}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-100 bg-white px-5 py-4">
          <div>
            <p className="text-sm font-bold text-ink-900">还没找到合适的项目？</p>
            <p className="mt-0.5 text-xs text-ink-500">发布你的项目或浏览全部机会，让更多创客看到。</p>
          </div>
          <Link href="/projects" className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 px-3 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-50">
            寻找合伙人 <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
