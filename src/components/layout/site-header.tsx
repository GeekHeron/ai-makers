"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useCurrentUser } from "@/lib/hooks/use-current-user";
import { cn } from "@/lib/utils";
import { NotificationLink } from "@/components/layout/notification-link";

const navLinks = [
  { label: "首页", href: "/" },
  { label: "创业社区", href: "/community" },
  { label: "AI 工具", href: "/tools" },
  { label: "产品发布", href: "/products" },
  { label: "项目合作", href: "/projects" },
  { label: "商业市场", href: "/market" },
  { label: "AI 助手", href: "/assistant" },
];

export function Brand() {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5">
      <Image src="/logo.png" alt="GEEKFORGE Logo" width={64} height={44} priority className="h-10 w-auto object-contain" />
      <span className="flex flex-col items-center gap-1 leading-none">
        <span className="text-[17px] font-semibold tracking-[0.02em] text-brand-600">苍鹭·创客空间</span>
        <span className="text-[17px] font-bold tracking-[0.08em] text-brand-600">GEEKFORGE</span>
      </span>
    </Link>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const { user, profile, displayName, avatarUrl, isAdmin } = useCurrentUser();

  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    const keyword = query.trim();
    if (!keyword) return;
    router.push(`/search?q=${encodeURIComponent(keyword)}`);
    setSearchOpen(false);
    setMobileOpen(false);
  }

  async function signOut() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setUserMenuOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Brand />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="主导航">
          {navLinks.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active ? "bg-brand-50 text-brand-700" : "text-ink-700 hover:bg-slate-100 hover:text-brand-700",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <NotificationLink compact />
          <form onSubmit={submitSearch} className={cn("hidden items-center md:flex", searchOpen ? "flex" : "hidden")}>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                ref={searchRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onBlur={() => !query && setSearchOpen(false)}
                placeholder="搜索工具、产品、项目…"
                aria-label="全站搜索"
                className="h-9 w-56 rounded-full border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-100"
              />
            </div>
          </form>
          <button
            type="button"
            onClick={() => setSearchOpen((value) => !value)}
            aria-label="打开搜索"
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink-500 transition hover:bg-slate-100 hover:text-brand-700 md:hidden"
          >
            <Search className="h-5 w-5" />
          </button>

          {user ? (
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setUserMenuOpen((value) => !value)}
                aria-expanded={userMenuOpen}
                className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-2.5 transition hover:border-brand-300 hover:bg-brand-50"
              >
                <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-brand-500 to-indigo-600 text-xs font-semibold text-white">
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img loading="lazy" decoding="async" src={avatarUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    displayName.slice(0, 1).toUpperCase()
                  )}
                </span>
                <span className="max-w-24 truncate text-sm font-medium text-ink-800">{displayName}</span>
                <ChevronDown className="h-3.5 w-3.5 text-ink-400" />
              </button>
              {userMenuOpen ? (
                <div className="absolute right-0 top-11 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-lift">
                  {profile ? (
                    <Link href={`/u/${profile.username}`} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-700 transition hover:bg-slate-50">
                      <UserRound className="h-4 w-4 text-ink-400" /> 我的主页
                    </Link>
                  ) : null}
                  <Link href="/dashboard" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-700 transition hover:bg-slate-50">
                    <LayoutDashboard className="h-4 w-4 text-ink-400" /> 个人中心
                  </Link>
                  <Link href="/dashboard/favorites" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-700 transition hover:bg-slate-50">
                    <Bookmark className="h-4 w-4 text-ink-400" /> 我的收藏
                  </Link>
                  <Link href="/dashboard/settings" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-700 transition hover:bg-slate-50">
                    <Settings className="h-4 w-4 text-ink-400" /> 账号设置
                  </Link>
                  {isAdmin ? (
                    <Link href="/admin" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-brand-700 transition hover:bg-brand-50">
                      <ShieldCheck className="h-4 w-4 text-brand-600" /> 管理后台
                    </Link>
                  ) : null}
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={signOut}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-700 transition hover:bg-slate-50"
                  >
                    <LogOut className="h-4 w-4 text-ink-400" /> 退出登录
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-ink-700 transition hover:bg-slate-100">
                登录
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(37,99,235,0.25)] transition hover:bg-brand-700"
              >
                免费注册 <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            aria-label={mobileOpen ? "关闭菜单" : "打开菜单"}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-700 transition hover:bg-slate-100 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {searchOpen ? (
        <form onSubmit={submitSearch} className="border-t border-slate-100 bg-white px-4 py-3 md:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              ref={searchRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索 AI 工具、创业项目、产品…"
              aria-label="全站搜索"
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-brand-400 focus:bg-white"
            />
          </div>
        </form>
      ) : null}

      {mobileOpen ? (
        <div className="border-t border-slate-100 bg-white px-4 pb-5 pt-2 lg:hidden">
          <nav className="grid gap-1" aria-label="移动端导航">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 transition hover:bg-brand-50 hover:text-brand-700"
              >
                {link.label}
              </Link>
            ))}
            {isAdmin ? (
              <Link href="/admin" className="rounded-lg px-3 py-2.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-50">
                管理后台
              </Link>
            ) : null}
          </nav>
          <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
            {user ? (
              <>
                <Link href="/dashboard" className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white">
                  <UserRound className="h-4 w-4" /> 个人中心
                </Link>
                <button type="button" onClick={signOut} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-ink-700">
                  退出
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-center text-sm font-medium text-ink-700">
                  登录
                </Link>
                <Link href="/register" className="flex-1 rounded-lg bg-brand-600 px-4 py-2.5 text-center text-sm font-semibold text-white">
                  免费注册
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
