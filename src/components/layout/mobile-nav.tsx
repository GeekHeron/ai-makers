"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseBusiness, Home, MessagesSquare, UserRound, Wrench } from "lucide-react";
import { isNavActive, type NavItem } from "./nav-items";
import { cn } from "@/lib/utils";

const items: NavItem[] = [
  { label: "首页", href: "/", icon: Home },
  { label: "社区", href: "/community", icon: MessagesSquare },
  { label: "工具", href: "/tools", icon: Wrench },
  { label: "市场", href: "/market", icon: BriefcaseBusiness },
  { label: "我的", href: "/dashboard", icon: UserRound },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 flex h-14 items-center justify-around border-t border-slate-200/80 bg-white/95 backdrop-blur-xl lg:hidden"
      aria-label="移动端底部导航"
    >
      {items.map((item) => {
        const active = isNavActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-full min-w-[58px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors",
              active ? "text-brand-700" : "text-ink-400",
            )}
          >
            <Icon className="h-5 w-5" strokeWidth={active ? 2.3 : 1.9} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
