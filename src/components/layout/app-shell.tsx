"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { LeftSidebar } from "./left-sidebar";
import { MobileNav } from "./mobile-nav";
import { RightSidebar } from "./right-sidebar";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { shellTitle, usesThreeColumnShell } from "@/lib/layout-routes";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // 认证、结算、个人中心、管理后台、条款与编辑器保留原有全宽布局。
  if (!usesThreeColumnShell(pathname)) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </div>
    );
  }

  const isHome = pathname === "/";

  return (
    <div className="min-h-screen bg-white">
      <div className="lg:hidden">
        <SiteHeader />
      </div>

      <div className="mx-auto flex w-full max-w-[1440px] items-start justify-center">
        <LeftSidebar />

        <main
          className={cn(
            "min-w-0 flex-1 border-slate-200/80 pb-16 lg:border-x lg:pb-0",
            isHome ? "lg:max-w-[860px]" : "lg:max-w-[700px]",
          )}
        >
          <div className="sticky top-0 z-30 hidden h-14 items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur-xl lg:flex">
            <h1 className="text-base font-semibold text-ink-900">{shellTitle(pathname)}</h1>
            <Link
              href="/search"
              aria-label="全站搜索"
              className="flex h-9 w-9 items-center justify-center rounded-full text-ink-500 transition hover:bg-slate-100 hover:text-brand-700"
            >
              <Search className="h-5 w-5" />
            </Link>
          </div>

          {children}

          <div className="hidden flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 px-5 py-5 text-[11px] text-ink-400 lg:flex">
            <span>© {new Date().getFullYear()} GEEKFORGE</span>
            <Link href="/about" className="transition hover:text-brand-600">关于</Link>
            <Link href="/terms" className="transition hover:text-brand-600">条款</Link>
            <Link href="/privacy" className="transition hover:text-brand-600">隐私</Link>
            <Link href="/ip-policy" className="transition hover:text-brand-600">知识产权</Link>
          </div>
        </main>

        <RightSidebar />
      </div>

      <MobileNav />
    </div>
  );
}
