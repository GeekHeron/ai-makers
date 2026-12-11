import { redirect } from "next/navigation";
import { getCurrentSession, isPrivileged } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import type { UserRole } from "@/types";

export interface AdminPageContext {
  user: { displayName: string; username: string; role: UserRole; email: string | null; avatarUrl: string | null };
  isSuper: boolean;
  userId: string;
}

/** 页面级管理员守卫：未配置跳首页、未登录跳登录、非管理员跳首页。 */
export async function requireAdminPage(): Promise<AdminPageContext | null> {
  if (!isSupabaseConfigured()) return null;
  const session = await getCurrentSession();
  if (!session) redirect("/login?next=/admin");
  if (!isPrivileged(session.profile)) redirect("/");

  return {
    user: {
      displayName: session.profile?.display_name ?? "管理员",
      username: session.profile?.username ?? "admin",
      role: session.profile?.role ?? "member",
      email: session.user.email ?? null,
      avatarUrl: session.profile?.avatar_url ?? null,
    },
    isSuper: session.profile?.role === "admin",
    userId: session.user.id,
  };
}
