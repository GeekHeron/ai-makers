"use client";

import { useEffect, useReducer } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export interface CurrentProfile {
  username: string;
  display_name: string;
  avatar_url: string | null;
  role?: "member" | "verified" | "moderator" | "admin";
}

/**
 * 三栏侧边栏与移动端顶栏可能同时挂载，这里共享一份会话状态：
 * 整个页面只有一次 Supabase 订阅和一次档案请求。
 */
let sharedUser: User | null = null;
let sharedProfile: CurrentProfile | null = null;
let initialized = false;
const listeners = new Set<() => void>();

function publish() {
  listeners.forEach((listener) => listener());
}

function init() {
  if (initialized) return;
  initialized = true;

  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;

  async function loadProfile() {
    try {
      const response = await fetch("/api/v1/users/me", { cache: "no-store" });
      const result = (await response.json()) as { success: boolean; data?: { profile: CurrentProfile } };
      sharedProfile = response.ok && result.success ? result.data?.profile ?? null : null;
    } catch {
      sharedProfile = null;
    }
    publish();
  }

  void supabase.auth.getUser().then(({ data }) => {
    sharedUser = data.user;
    publish();
    if (data.user) void loadProfile();
  });

  supabase.auth.onAuthStateChange((_event, session) => {
    sharedUser = session?.user ?? null;
    sharedProfile = null;
    publish();
    if (sharedUser) void loadProfile();
  });
}

export function useCurrentUser() {
  const [, rerender] = useReducer((value: number) => value + 1, 0);

  useEffect(() => {
    const listener = () => rerender();
    listeners.add(listener);
    init();
    return () => {
      listeners.delete(listener);
    };
  }, []);

  const displayName =
    sharedProfile?.display_name ||
    sharedUser?.user_metadata?.full_name ||
    sharedUser?.email?.split("@")[0] ||
    "创客";
  const avatarUrl = sharedProfile?.avatar_url ?? null;
  const isAdmin = sharedProfile?.role === "moderator" || sharedProfile?.role === "admin";

  return { user: sharedUser, profile: sharedProfile, displayName, avatarUrl, isAdmin };
}
