import {
  BriefcaseBusiness,
  Home,
  LayoutDashboard,
  MessagesSquare,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
  UsersRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const primaryNav: NavItem[] = [
  { label: "首页", href: "/", icon: Home },
  { label: "创业社区", href: "/community", icon: MessagesSquare },
  { label: "AI 工具", href: "/tools", icon: Wrench },
  { label: "产品发布", href: "/products", icon: Rocket },
  { label: "项目合作", href: "/projects", icon: UsersRound },
  { label: "商业市场", href: "/market", icon: BriefcaseBusiness },
  { label: "AI 助手", href: "/assistant", icon: Sparkles },
];

export const utilityNav: NavItem[] = [
  { label: "全站搜索", href: "/search", icon: Search },
  { label: "个人中心", href: "/dashboard", icon: LayoutDashboard },
];

export const adminNav: NavItem = { label: "管理后台", href: "/admin", icon: ShieldCheck };

export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
