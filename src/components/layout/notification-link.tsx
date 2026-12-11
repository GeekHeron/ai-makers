"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useUnreadNotifications } from "@/lib/hooks/use-unread-notifications";

/** 顶栏/侧栏共用的通知入口，未读数来自服务端真实记录。 */
export function NotificationLink({ compact = false }: { compact?: boolean }) {
  const unread = useUnreadNotifications();

  return (
    <Link
      href="/dashboard/notifications"
      aria-label={`消息通知${unread > 0 ? `，${unread} 条未读` : ""}`}
      className={compact
        ? "relative flex h-9 w-9 items-center justify-center rounded-full text-ink-500 transition hover:bg-slate-100 hover:text-brand-700"
        : "relative flex h-10 w-10 items-center justify-center rounded-full text-ink-500 transition hover:bg-slate-100 hover:text-brand-700"}
    >
      <Bell className="h-5 w-5" />
      {unread > 0 ? (
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
          {unread > 99 ? "99+" : unread}
        </span>
      ) : null}
    </Link>
  );
}
