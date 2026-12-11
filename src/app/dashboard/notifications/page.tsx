import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NotificationCenter } from "@/components/dashboard/notification-center";
import { ConfigNotice } from "@/components/dashboard/config-notice";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getCurrentSession } from "@/lib/auth/session";
import { listNotifications } from "@/lib/data/notifications";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "消息通知" };

export default async function NotificationsPage() {
  if (!isSupabaseConfigured()) return <ConfigNotice />;
  const session = await getCurrentSession();
  if (!session) redirect("/login?next=/dashboard/notifications");
  if (!session.profile) return <ConfigNotice />;

  const supabase = await getSupabaseServerClient();
  const initial = supabase
    ? await listNotifications(supabase, session.user.id, { pageSize: 50 }).catch(() => ({ items: [], total: 0, unreadCount: 0 }))
    : { items: [], total: 0, unreadCount: 0 };

  return (
    <DashboardShell
      user={{
        displayName: session.profile.display_name,
        username: session.profile.username,
        avatarUrl: session.profile.avatar_url,
        role: session.profile.role,
        email: session.user.email ?? null,
      }}
    >
      <NotificationCenter initialItems={initial.items} initialUnread={initial.unreadCount} />
    </DashboardShell>
  );
}
