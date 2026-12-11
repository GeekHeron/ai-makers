"use client";

import Link from "next/link";
import { ArrowRight, Sparkles, UsersRound } from "lucide-react";
import { formatNumber, useHomeData } from "@/lib/hooks/use-home-data";

export function JoinCTA() {
  const { data } = useHomeData();
  const stats = data?.stats;

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14">
      <div className="relative overflow-hidden rounded-2xl border border-brand-200/60 bg-[linear-gradient(135deg,#1e3a8a_0%,#2563eb_55%,#6d28d9_100%)] px-6 py-10 text-white sm:px-8">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: "radial-gradient(circle at 2px 2px, white 1px, transparent 0)",
            backgroundSize: "20px 20px",
          }}
        />
        <div className="relative">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white/90">
            <Sparkles className="h-3 w-3" /> GEEKFORGE · 苍鹭创客空间
          </div>
          <h2 className="mt-4 text-2xl font-bold leading-tight sm:text-3xl">
            把你的下一个想法，变成真正的生意。
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-7 text-white/85">
            这里有工具、产品、伙伴与真实商业需求。注册即可发布内容、收藏机会、申请合作，和一群正在行动的创客一起把 AI 创意落地。
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-brand-700 transition hover:bg-brand-50"
            >
              免费注册 <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/community"
              className="inline-flex items-center gap-2 rounded-xl border border-white/40 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              <UsersRound className="h-4 w-4" /> 加入社区
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-7 gap-y-2 border-t border-white/20 pt-5 text-xs text-white/80">
            <span><strong className="mr-1 text-base font-bold text-white">{formatNumber(stats?.users)}</strong> 位创客</span>
            <span><strong className="mr-1 text-base font-bold text-white">{formatNumber(stats?.posts)}</strong> 篇讨论</span>
            <span><strong className="mr-1 text-base font-bold text-white">{formatNumber(stats?.opportunities)}</strong> 条机会</span>
          </div>
        </div>
      </div>
    </section>
  );
}
