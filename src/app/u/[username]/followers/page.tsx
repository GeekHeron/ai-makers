import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FollowListView } from "@/components/users/follow-list-view";
import { getCurrentSession } from "@/lib/auth/session";
import { listFollowUsers } from "@/lib/data/follows";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { pageMetadata } from "@/lib/seo";

type Props = {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  return pageMetadata({
    title: `@${username} 的关注者`,
    description: `查看 @${username} 的关注者列表，发现更多 GEEKFORGE AI 创业社区创客。`,
    path: `/u/${username}/followers`,
    index: false,
  });
}

export default async function FollowersPage({ params, searchParams }: Props) {
  const { username } = await params;
  const { page: rawPage } = await searchParams;
  const page = Math.max(1, Number(rawPage ?? 1) || 1);
  const pageSize = 20;
  const configured = isSupabaseConfigured();
  const session = configured ? await getCurrentSession() : null;
  const admin = configured ? getSupabaseAdminClient() : null;

  const result = admin
    ? await listFollowUsers(admin, { username, direction: "followers", viewerId: session?.user.id ?? null, page, pageSize }).catch(() => null)
    : null;
  if (!result) notFound();

  return (
    <FollowListView
      username={username}
      direction="followers"
      items={result.items}
      total={result.total}
      page={page}
      pageSize={pageSize}
      viewerId={session?.user.id ?? null}
      isSelf={session?.user.id === result.profileId}
      isLoggedIn={Boolean(session)}
      configured={configured}
    />
  );
}
