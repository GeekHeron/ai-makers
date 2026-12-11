"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Package,
  Send,
  Settings,
  UserRound,
  Bell,
  Sparkles,
  ReceiptText,
} from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "概览", icon: LayoutDashboard },
  { href: "/dashboard/profile", label: "个人资料", icon: UserRound },
  { href: "/dashboard/posts", label: "我的帖子", icon: FileText },
  { href: "/dashboard/products", label: "我的产品", icon: Package },
  { href: "/dashboard/projects", label: "我的项目", icon: FolderKanban },
  { href: "/dashboard/applications", label: "合作申请", icon: Send },
  { href: "/dashboard/orders", label: "我的订单", icon: ReceiptText },
  { href: "/dashboard/favorites", label: "我的收藏", icon: Bookmark },
  { href: "/dashboard/ai-usage", label: "AI 用量", icon: Sparkles },
  { href: "/dashboard/notifications", label: "通知中心", icon: Bell },
  { href: "/dashboard/settings", label: "账号设置", icon: Settings },
];

export function DashboardSidebar() {
  const pathname = usePathname();
  return (
    <nav aria-label="个人中心导航" className="flex gap-1 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
      {items.map((item) => {
        const active = item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition",
              active ? "bg-brand-50 text-brand-700" : "text-ink-500 hover:bg-slate-50 hover:text-brand-700",
            )}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
