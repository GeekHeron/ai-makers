"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  MessagesSquare,
  Rocket,
  Sparkles,
  UsersRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { formatNumber, useHomeData } from "@/lib/hooks/use-home-data";
import { SectionHeading } from "@/components/ui/section-heading";
import { cn } from "@/lib/utils";

const modules: { key: string; title: string; description: string; href: string; icon: string; tint: string }[] = [
  { key: "community", title: "AI 创业社区", description: "交流创业复盘、技术选型与变现经验，连接同频创客。", href: "/community", icon: "MessagesSquare", tint: "from-blue-500 to-indigo-600" },
  { key: "tools", title: "AI 工具导航", description: "按分类发现高质量中文 AI 工具，查看真实评分与评价。", href: "/tools", icon: "Wrench", tint: "from-violet-500 to-purple-600" },
  { key: "products", title: "AI 产品发布", description: "展示社区创客正在打造的 AI 产品，获取反馈与关注。", href: "/products", icon: "Rocket", tint: "from-emerald-500 to-teal-600" },
  { key: "projects", title: "创业项目合作", description: "发布项目、申请合作，找到能力互补的创业伙伴。", href: "/projects", icon: "UsersRound", tint: "from-amber-500 to-orange-600" },
  { key: "market", title: "AI 商业市场", description: "AI 服务与商业需求的信息展示与撮合。", href: "/market", icon: "BriefcaseBusiness", tint: "from-sky-500 to-blue-600" },
  { key: "requests", title: "商业需求大厅", description: "发布或承接真实的 AI 商业合作需求。", href: "/requests", icon: "Sparkles", tint: "from-rose-500 to-pink-600" },
];

const icons: Record<string, LucideIcon> = {
  MessagesSquare,
  Wrench,
  Rocket,
  UsersRound,
  BriefcaseBusiness,
  Sparkles,
};

export function ModulesSection() {
  const { data, loading } = useHomeData();
  const stats = data?.stats;

  function statFor(key: string): string {
    if (loading) return "加载中…";
    if (key === "community") return `${formatNumber(stats?.posts)} 篇帖子`;
    if (key === "tools") return `${formatNumber(stats?.tools)} 个工具`;
    if (key === "products") return `${formatNumber(stats?.products)} 个产品`;
    if (key === "projects") return `${formatNumber(stats?.projects)} 个项目`;
    return `${formatNumber(stats?.opportunities)} 条机会`;
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <SectionHeading
        eyebrow="Core Modules"
        title="六大核心板块，覆盖 AI 创业全链路"
        description="从发现工具到发布产品，从寻找伙伴到承接商业需求，一个社区完成所有关键连接。"
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((module, index) => {
          const Icon = icons[module.icon] ?? Sparkles;
          return (
            <Link
              key={module.key}
              href={module.href}
              style={{ animationDelay: `${index * 60}ms` }}
              className="group relative animate-fade-up overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-card transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift"
            >
              <div aria-hidden className={cn("absolute -right-10 -top-10 h-28 w-28 rounded-full bg-gradient-to-br opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-20", module.tint)} />
              <div className="flex items-start justify-between">
                <span className={cn("flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm", module.tint)}>
                  <Icon className="h-6 w-6" strokeWidth={1.9} />
                </span>
                <ArrowUpRight className="h-5 w-5 text-ink-400 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-600" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-ink-900">{module.title}</h3>
              <p className="mt-2 min-h-12 text-sm leading-6 text-ink-500">{module.description}</p>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="text-xs font-medium text-brand-600">{statFor(module.key)}</span>
                <span className="text-xs font-semibold text-ink-700 transition group-hover:text-brand-600">立即进入 →</span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
