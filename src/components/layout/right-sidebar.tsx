"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  FileText,
  MessagesSquare,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
  UsersRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { getSiteLegalInfo } from "@/lib/legal/site-info";

const trending: { label: string; caption: string; href: string; icon: LucideIcon }[] = [
  { label: "创业社区", caption: "复盘 · 经验 · 同频创客", href: "/community", icon: MessagesSquare },
  { label: "AI 工具", caption: "发现好用的中文 AI 工具", href: "/tools", icon: Wrench },
  { label: "产品发布", caption: "看看创客们在造什么", href: "/products", icon: Rocket },
  { label: "项目合作", caption: "找到互补的创业伙伴", href: "/projects", icon: UsersRound },
  { label: "商业市场", caption: "真实需求与 AI 服务", href: "/market", icon: BriefcaseBusiness },
  { label: "优秀创作者", caption: "认证创客 · 真实贡献记录", href: "/creators", icon: Sparkles },
];

const legalLinks = [
  { label: "关于我们", href: "/about" },
  { label: "服务条款", href: "/terms" },
  { label: "隐私政策", href: "/privacy" },
  { label: "AI 服务协议", href: "/ai-terms" },
  { label: "市场服务协议", href: "/market-terms" },
  { label: "退款与争议", href: "/refund-policy" },
  { label: "知识产权", href: "/ip-policy" },
];

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white ${className}`}>{children}</section>;
}

export function RightSidebar() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const legal = getSiteLegalInfo();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const keyword = query.trim();
    if (keyword) router.push(`/search?q=${encodeURIComponent(keyword)}`);
  }

  return (
    <aside className="sticky top-0 hidden h-screen w-[320px] shrink-0 overflow-y-auto border-l border-slate-200/80 bg-white px-4 py-5 xl:block">
      <form onSubmit={submit} className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索 GEEKFORGE"
          aria-label="全站搜索"
          className="h-10 w-full rounded-full border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-100"
        />
      </form>

      <Card className="mt-5">
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
          <Sparkles className="h-4 w-4 text-brand-600" />
          <h2 className="text-sm font-semibold text-ink-900">热门板块</h2>
        </div>
        <div className="divide-y divide-slate-50">
          {trending.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="flex items-center gap-3 px-4 py-3 transition hover:bg-slate-50">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-ink-800">{item.label}</span>
                  <span className="block truncate text-[11px] text-ink-400">{item.caption}</span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-400" />
              </Link>
            );
          })}
        </div>
      </Card>

      <Card className="mt-4 p-4">
        <h2 className="text-sm font-semibold text-ink-900">快速入口</h2>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link href="/requests/create" className="rounded-xl bg-brand-50 px-3 py-2.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-100">
            发布商业需求
          </Link>
          <Link href="/assistant" className="rounded-xl bg-indigo-50 px-3 py-2.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100">
            问 AI 助手
          </Link>
          <Link href="/dashboard" className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-ink-700 transition hover:border-brand-300">
            个人中心
          </Link>
          <Link href="/pricing" className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-ink-700 transition hover:border-brand-300">
            平台费率
          </Link>
        </div>
      </Card>

      <Card className="mt-4 p-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <h2 className="text-sm font-semibold text-ink-900">平台信息</h2>
        </div>
        <dl className="mt-3 space-y-2 text-[11px] leading-5 text-ink-500">
          <div className="flex justify-between gap-2">
            <dt>运营主体</dt>
            <dd className="max-w-[62%] truncate text-right text-ink-700">{legal.operatorName ?? "待配置"}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>ICP 备案</dt>
            <dd className="text-right text-amber-700">{legal.icpNumber ?? "办理中"}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>条款版本</dt>
            <dd className="text-right text-ink-700">{legal.termsVersion}</dd>
          </div>
        </dl>
        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-slate-100 pt-3">
          {legalLinks.map((link) => (
            <Link key={link.href} href={link.href} className="inline-flex items-center gap-0.5 text-[11px] text-ink-400 transition hover:text-brand-600">
              <FileText className="h-3 w-3" /> {link.label}
            </Link>
          ))}
        </div>
        <p className="mt-3 text-[10px] leading-4 text-ink-400">
          © {new Date().getFullYear()} GEEKFORGE · 苍鹭创客空间
        </p>
      </Card>
    </aside>
  );
}
