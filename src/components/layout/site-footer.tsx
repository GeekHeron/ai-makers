import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Github, Globe, Mail } from "lucide-react";
import { getSiteLegalInfo } from "@/lib/legal/site-info";

const columns = [
  {
    title: "探索",
    links: [
      { label: "AI 创业社区", href: "/community" },
      { label: "AI 工具导航", href: "/tools" },
      { label: "AI 产品发布", href: "/products" },
      { label: "创业项目合作", href: "/projects" },
    ],
  },
  {
    title: "商业",
    links: [
      { label: "商业需求大厅", href: "/market" },
      { label: "费率说明", href: "/pricing" },
      { label: "AI 智能助手", href: "/assistant" },
      { label: "全站搜索", href: "/search" },
      { label: "个人中心", href: "/dashboard" },
    ],
  },
  {
    title: "关于",
    links: [
      { label: "关于我们", href: "/about" },
      { label: "服务条款", href: "/terms" },
      { label: "隐私政策", href: "/privacy" },
      { label: "社区内容规则", href: "/community-rules" },
      { label: "AI 服务协议", href: "/ai-terms" },
      { label: "AI 使用规则", href: "/ai-service-rules" },
      { label: "订单交易规则", href: "/orders" },
      { label: "市场服务协议", href: "/market-terms" },
      { label: "退款与争议", href: "/refund-policy" },
      { label: "知识产权政策", href: "/ip-policy" },
    ],
  },
];

export function SiteFooter() {
  const legal = getSiteLegalInfo();
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_2fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <Image src="/logo.png" alt="GEEKFORGE Logo" width={64} height={44} className="h-10 w-auto object-contain" />
              <span className="flex flex-col items-center gap-1 leading-none">
                <span className="text-[17px] font-semibold tracking-[0.02em] text-brand-600">苍鹭·创客空间</span>
                <span className="text-[17px] font-bold tracking-[0.08em] text-brand-600">GEEKFORGE</span>
              </span>
            </div>
            <p className="mt-5 max-w-sm text-sm leading-7 text-ink-500">
              连接 AI 工具、产品、人才与商业机会，帮助每一位中国创客把想法变成真正的产品与生意。
            </p>
            <div className="mt-5 flex gap-3">
              <a href="mailto:geekjianfeng@gmail.com" aria-label="联系我们" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-ink-500 transition hover:border-brand-300 hover:text-brand-600">
                <Mail className="h-4 w-4" />
              </a>
              <a href="https://github.com/GeekHeron" target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-ink-500 transition hover:border-brand-300 hover:text-brand-600">
                <Github className="h-4 w-4" />
              </a>
              <a href="https://geekheron.space/about.html" target="_blank" rel="noopener noreferrer" aria-label="开发者" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-ink-500 transition hover:border-brand-300 hover:text-brand-600">
                <Globe className="h-4 w-4" />
              </a>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {columns.map((column) => (
              <div key={column.title}>
                <h3 className="mb-4 text-sm font-semibold text-ink-900">{column.title}</h3>
                <ul className="space-y-3">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link href={link.href} className="inline-flex items-center gap-1 text-sm text-ink-500 transition hover:text-brand-600">
                        {link.label}
                        {link.href.startsWith("http") ? <ArrowUpRight className="h-3 w-3" /> : null}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-12 border-t border-slate-100 pt-6 text-xs leading-6 text-ink-400">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} GEEKFORGE · 苍鹭创客空间. All rights reserved.</p>
            <p>面向中国市场的 AI 创业生态社区 · 内容由社区用户贡献</p>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            <span>运营主体：{legal.operatorName ?? "待配置"}</span>
            <span>ICP 备案：{legal.icpNumber ?? "备案办理中"}</span>
            {legal.policeNumber ? <span>公安备案：{legal.policeNumber}</span> : null}
            {legal.unifiedSocialCreditCode ? <span>统一社会信用代码：{legal.unifiedSocialCreditCode}</span> : null}
          </div>
          {legal.icpPending ? (
            <p className="mt-1 text-amber-700">ICP 备案正在办理中，取得备案号后将据实公示；本站不展示虚假备案信息。</p>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
