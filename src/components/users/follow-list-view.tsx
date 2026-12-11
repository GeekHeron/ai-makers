import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, UserRound } from "lucide-react";
import type { FollowListItem } from "@/lib/data/follows";
import { FollowButton } from "@/components/users/follow-button";
import { UserAvatar } from "@/components/ui/user-avatar";

export function FollowListView({
  username,
  direction,
  items,
  total,
  page,
  pageSize,
  viewerId,
  isSelf,
  isLoggedIn,
  configured,
}: {
  username: string;
  direction: "followers" | "following";
  items: FollowListItem[];
  total: number;
  page: number;
  pageSize: number;
  viewerId: string | null;
  isSelf: boolean;
  isLoggedIn: boolean;
  configured: boolean;
}) {
  const isFollowers = direction === "followers";
  const title = isFollowers ? "关注者" : "正在关注";
  const base = `/u/${username}/${direction}`;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Link href={`/u/${username}`} className="inline-flex items-center gap-1.5 text-sm text-ink-500 transition hover:text-brand-600">
        <ArrowLeft className="h-4 w-4" /> 返回 @${username} 的主页
      </Link>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-ink-900">{title}</h1>
            <p className="mt-1 text-sm text-ink-500">共 {total} 位创客</p>
          </div>
          <div className="flex rounded-lg bg-slate-100 p-1 text-xs font-semibold">
            <Link href={`/u/${username}/followers`} className={isFollowers ? "rounded-md bg-white px-3 py-1.5 text-brand-700 shadow-sm" : "px-3 py-1.5 text-ink-500"}>关注者</Link>
            <Link href={`/u/${username}/following`} className={!isFollowers ? "rounded-md bg-white px-3 py-1.5 text-brand-700 shadow-sm" : "px-3 py-1.5 text-ink-500"}>正在关注</Link>
          </div>
        </div>

        {!configured ? (
          <p className="mt-6 rounded-xl border border-dashed border-slate-300 py-12 text-center text-sm text-ink-400">配置 Supabase 后展示真实关注列表。</p>
        ) : items.length > 0 ? (
          <ul className="mt-6 divide-y divide-slate-100">
            {items.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-3 py-4">
                <Link href={`/u/${item.username}`}>
                  <UserAvatar src={item.avatar_url} name={item.display_name} className="h-11 w-11" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/u/${item.username}`} className="group">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-ink-900 group-hover:text-brand-700">
                      {item.display_name}
                      {item.is_verified ? <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-medium text-brand-700">已认证</span> : null}
                    </span>
                  </Link>
                  <p className="mt-0.5 truncate text-xs text-ink-500">@{item.username}</p>
                  {item.bio ? <p className="mt-1 line-clamp-1 text-xs text-ink-500">{item.bio}</p> : null}
                </div>
                {!isSelf && viewerId !== item.id ? (
                  <FollowButton
                    targetId={item.id}
                    username={item.username}
                    initialFollowing={item.initialFollowing}
                    initialFollowers={0}
                    isLoggedIn={isLoggedIn}
                    showCount={false}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-slate-200 py-14 text-ink-400">
            <UserRound className="h-8 w-8" />
            <p className="mt-2 text-sm">这里还没有人</p>
          </div>
        )}

        {totalPages > 1 ? (
          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
            {page > 1 ? (
              <Link href={`${base}?page=${page - 1}`} className="inline-flex items-center gap-1 text-ink-500 hover:text-brand-700"><ChevronLeft className="h-4 w-4" /> 上一页</Link>
            ) : <span />}
            <span className="text-xs text-ink-400">第 {page} / {totalPages} 页</span>
            {page < totalPages ? (
              <Link href={`${base}?page=${page + 1}`} className="inline-flex items-center gap-1 text-ink-500 hover:text-brand-700">下一页 <ChevronRight className="h-4 w-4" /></Link>
            ) : <span />}
          </div>
        ) : null}
      </div>
    </div>
  );
}
