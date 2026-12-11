"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, LogOut, PenLine } from "lucide-react";
import { Brand } from "./site-header";
import { adminNav, isNavActive, primaryNav, utilityNav, type NavItem } from "./nav-items";
import { useCurrentUser } from "@/lib/hooks/use-current-user";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { NotificationLink } from "@/components/layout/notification-link";

function NavLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const active = isNavActive(pathname, item.href);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3.5 rounded-xl px-3 py-2.5 text-[15px] font-medium transition-colors",
        active
          ? "bg-brand-50 text-brand-700"
          : "text-ink-700 hover:bg-slate-100 hover:text-brand-700",
      )}
    >
      <Icon className={cn("h-5 w-5 shrink-0", active ? "text-brand-600" : "text-ink-500")} strokeWidth={active ? 2.3 : 1.9} />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

export function LeftSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, displayName, avatarUrl, isAdmin } = useCurrentUser();

  async function signOut() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <aside className="sticky top-0 hidden h-screen w-[236px] shrink-0 flex-col border-r border-slate-200/80 bg-white px-3 py-5 lg:flex xl:w-[252px]">
      <div className="px-2">
        <Brand />
      </div>

      <nav className="mt-7 flex-1 space-y-1" aria-label="主导航">
        {primaryNav.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} />
        ))}
        <div className="my-3 border-t border-slate-100" />
        {utilityNav.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} />
        ))}
        <div className="pl-3">
          <NotificationLink compact />
        </div>
        {isAdmin ? <NavLink item={adminNav} pathname={pathname} /> : null}
      </nav>

      <Link
        href="/community/create"
        className="mt-3 flex items-center justify-center gap-2 rounded-full bg-brand-600 px-4 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(37,99,235,0.22)] transition hover:bg-brand-700"
      >
        <PenLine className="h-4 w-4" /> 发布内容
      </Link>

      <div className="mt-4 border-t border-slate-100 pt-3">
        {user ? (
          <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
            <Link href="/dashboard" className="flex min-w-0 flex-1 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-brand-500 to-indigo-600 text-sm font-semibold text-white">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img loading="lazy" decoding="async" src={avatarUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  displayName.slice(0, 1).toUpperCase()
                )}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-ink-800">{displayName}</span>
                <span className="block truncate text-xs text-ink-400">
                  {profile?.username ? `@${profile.username}` : "查看个人中心"}
                </span>
              </span>
            </Link>
            <button
              type="button"
              onClick={signOut}
              aria-label="退出登录"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-400 transition hover:bg-slate-100 hover:text-brand-700"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-2 px-1">
            <Link href="/login" className="block rounded-full border border-slate-200 px-4 py-2 text-center text-sm font-medium text-ink-700 transition hover:border-brand-300 hover:text-brand-700">
              登录
            </Link>
            <Link href="/register" className="block rounded-full bg-ink-900 px-4 py-2 text-center text-sm font-semibold text-white transition hover:bg-brand-700">
              免费注册
            </Link>
          </div>
        )}
        <Link
          href="/about"
          className="mt-3 flex items-center gap-1 px-2 text-[11px] text-ink-400 transition hover:text-brand-600"
        >
          关于 GEEKFORGE <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
    </aside>
  );
}
