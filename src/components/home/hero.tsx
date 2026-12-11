"use client";

import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, Rocket, UsersRound, Wrench } from "lucide-react";
import { formatNumber, useHomeData } from "@/lib/hooks/use-home-data";

const entries = [
  { label: "发现 AI 工具", href: "/tools", icon: Wrench, tint: "from-blue-500 to-indigo-600" },
  { label: "发布 AI 产品", href: "/products/create", icon: Rocket, tint: "from-violet-500 to-purple-600" },
  { label: "寻找创业伙伴", href: "/projects", icon: UsersRound, tint: "from-emerald-500 to-teal-600" },
  { label: "获取商业机会", href: "/market", icon: BriefcaseBusiness, tint: "from-amber-500 to-orange-600" },
];

export function Hero() {
  const { data } = useHomeData();
  const stats = data?.stats;

  return (
    <section className="relative overflow-hidden border-b border-slate-200/70 bg-[linear-gradient(180deg,#f6f9ff_0%,#ffffff_100%)]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(148,163,184,0.10) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.10) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
          maskImage: "linear-gradient(to bottom, black 0%, transparent 90%)",
        }}
      />
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-brand-200/40 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50/80 px-3 py-1 text-xs font-semibold text-brand-700">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
          GEEKFORGE · 苍鹭创客空间
        </div>

        <h1 className="mt-5 text-[2.25rem] font-bold leading-[1.2] tracking-tight text-ink-900 sm:text-[2.85rem]">
          让 <span className="bg-gradient-to-r from-brand-600 via-blue-600 to-indigo-600 bg-clip-text text-transparent">AI 创意</span>，成为真正的商业机会。
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-ink-500 sm:text-base">
          发现 AI 工具、发布创新产品、寻找创业伙伴、连接商业需求，让创意从想法走向商业价值。
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(37,99,235,0.22)] transition hover:bg-brand-700"
          >
            免费注册 <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/community"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-ink-800 transition hover:border-brand-300 hover:text-brand-700"
          >
            加入社区
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {entries.map((entry) => {
            const Icon = entry.icon;
            return (
              <Link
                key={entry.href}
                href={entry.href}
                className="group flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-3 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift"
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${entry.tint} text-white`}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 text-sm font-semibold text-ink-800 transition group-hover:text-brand-700">{entry.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap gap-x-7 gap-y-2 border-t border-slate-200/70 pt-5 text-xs text-ink-500">
          <span><strong className="mr-1 text-sm font-bold text-ink-900">{formatNumber(stats?.tools)}</strong> 个 AI 工具</span>
          <span><strong className="mr-1 text-sm font-bold text-ink-900">{formatNumber(stats?.products)}</strong> 个产品</span>
          <span><strong className="mr-1 text-sm font-bold text-ink-900">{formatNumber(stats?.posts)}</strong> 篇社区讨论</span>
          <span><strong className="mr-1 text-sm font-bold text-ink-900">{formatNumber(stats?.opportunities)}</strong> 条商业机会</span>
        </div>
      </div>
    </section>
  );
}
