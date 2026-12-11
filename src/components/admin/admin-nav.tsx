"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BriefcaseBusiness,
  FileText,
  Flag,
  FolderKanban,
  Inbox,
  CreditCard,
  LayoutDashboard,
  Package,
  ScrollText,
  UsersRound,
  Wrench,
} from "lucide-react";
import type { UserRole } from "@/types";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  superOnly?: boolean;
}

const groups: { section: string; items: NavItem[] }[] = [
  { section: "概览", items: [{ href: "/admin", label: "仪表盘", icon: LayoutDashboard }] },
  {
    section: "审核管理",
    items: [
      { href: "/admin/posts", label: "帖子审核", icon: FileText },
      { href: "/admin/tools", label: "工具审核", icon: Wrench },
      { href: "/admin/products", label: "产品审核", icon: Package },
      { href: "/admin/projects", label: "项目审核", icon: FolderKanban },
      { href: "/admin/services", label: "服务审核", icon: BriefcaseBusiness },
      { href: "/admin/requests", label: "需求审核", icon: Inbox },
    ],
  },
  {
    section: "系统管理",
    items: [
      { href: "/admin/orders", label: "订单管理", icon: CreditCard },
      { href: "/admin/users", label: "用户管理", icon: UsersRound, superOnly: true },
      { href: "/admin/reports", label: "举报处理", icon: Flag },
      { href: "/admin/audit-logs", label: "审计日志", icon: ScrollText },
      { href: "/admin/analytics", label: "数据统计", icon: BarChart3 },
    ],
  },
];

export function AdminNav({ role }: { role: UserRole }) {
  const pathname = usePathname();
  return (
    <nav aria-label="管理后台导航" className="space-y-4">
      {groups.map((group) => (
        <div key={group.section}>
          <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-ink-400">{group.section}</p>
          <div className="mt-1 space-y-0.5">
            {group.items
              .filter((item) => !item.superOnly || role === "admin")
              .map((item) => {
                const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition",
                      active ? "bg-brand-50 text-brand-700" : "text-ink-500 hover:bg-slate-50 hover:text-brand-700",
                    )}
                  >
                    <item.icon className="h-3.5 w-3.5 shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
          </div>
        </div>
      ))}
    </nav>
  );
}
