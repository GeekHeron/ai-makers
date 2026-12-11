import type { User } from "@supabase/supabase-js";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { Profile } from "@/types";

export interface SessionContext {
  user: User;
  profile: Profile | null;
}

/** 获取当前登录用户。未登录、未配置或已封禁时返回 null。 */
export async function getCurrentSession(): Promise<SessionContext | null> {
  const supabase = await getSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_url, bio, role, is_verified, is_banned, created_at, updated_at")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profile?.is_banned) return null;
  return { user: data.user, profile: (profile as Profile | null) ?? null };
}

/** 判断用户是否拥有管理员权限（内容管理员或超级管理员）。 */
export function isPrivileged(profile: Profile | null): boolean {
  return profile?.role === "moderator" || profile?.role === "admin";
}

export function isSuperAdmin(profile: Profile | null): boolean {
  return profile?.role === "admin";
}
