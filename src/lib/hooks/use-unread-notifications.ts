"use client";

import { useEffect, useReducer } from "react";
import { useCurrentUser } from "@/lib/hooks/use-current-user";

/** 顶栏与侧栏可能同时挂载，共享一份未读通知数，避免重复请求。 */
let unread = 0;
let initializedFor: string | null = null;
const listeners = new Set<() => void>();

function publish() {
  listeners.forEach((listener) => listener());
}

function load(userId: string) {
  if (initializedFor === userId) return;
  initializedFor = userId;
  fetch("/api/v1/notifications?unread=1&pageSize=1", { cache: "no-store" })
    .then((response) => response.json())
    .then((result: { success: boolean; data?: { unreadCount: number } }) => {
      if (result.success) unread = result.data?.unreadCount ?? 0;
    })
    .catch(() => undefined)
    .finally(publish);
}

export function useUnreadNotifications() {
  const { user } = useCurrentUser();
  const userId = user?.id;
  const [, rerender] = useReducer((value: number) => value + 1, 0);

  useEffect(() => {
    const listener = () => rerender();
    listeners.add(listener);
    if (userId) {
      load(userId);
    } else {
      unread = 0;
      initializedFor = null;
    }
    return () => {
      listeners.delete(listener);
    };
  }, [userId]);

  return unread;
}
