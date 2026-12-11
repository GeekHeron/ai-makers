"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronLeft, ChevronRight, Eye, Flame, Heart, Loader2, MessageCircle, Search, Sparkles, Star } from "lucide-react";
import type { CommunityPost, Paginated, PostCategoryRef } from "@/types";
import { cn, formatCount } from "@/lib/utils";
import { UserAvatar } from "@/components/ui/user-avatar";

interface CommunityExplorerProps {
  initial: Paginated<CommunityPost>;
  categories: PostCategoryRef[];
  tags: PostCategoryRef[];
  filters: { q?: string; category?: string; tag?: string; sort?: "latest" | "hot" | "featured"; page?: number };
  configured: boolean;
  isLoggedIn: boolean;
}

function relativeTime(value: string): string {
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;
  return new Date(value).toLocaleDateString("zh-CN");
}

const sortOptions = [
  { value: "latest", label: "最新发布", icon: Sparkles },
  { value: "hot", label: "热门讨论", icon: Flame },
  { value: "featured", label: "精华内容", icon: Star },
] as const;

const TAG_PREVIEW_COUNT = 8;

export function CommunityExplorer({
  initial,
  categories,
  tags,
  filters,
  configured,
  isLoggedIn,
}: CommunityExplorerProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [keyword, setKeyword] = useState(filters.q ?? "");
  const [tagsExpanded, setTagsExpanded] = useState(false);

  function navigate(patch: Record<string, string | number | undefined>) {
    const params = new URLSearchParams();
    const next = {
      q: filters.q,
      category: filters.category,
      tag: filters.tag,
      sort: filters.sort,
      page: filters.page,
      ...patch,
    };
    Object.entries(next).forEach(([key, value]) => {
      if (value !== undefined && value !== "" && value !== 1) params.set(key, String(value));
    });
    const query = params.toString();
    startTransition(() => router.push(query ? `/community?${query}` : "/community"));
  }

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    navigate({ q: keyword.trim() || undefined, page: 1 });
  }

  const visibleTags = tagsExpanded
    ? tags
    : !filters.tag
      ? tags.slice(0, TAG_PREVIEW_COUNT)
      : (() => {
          const selected = tags.find((tag) => tag.slug === filters.tag);
          const preview = tags.slice(0, TAG_PREVIEW_COUNT - 1);
          return selected && !preview.some((tag) => tag.id === selected.id)
            ? [selected, ...preview]
            : preview;
        })();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">GEEKFORGE Community</p>
          <h1 className="mt-2 text-3xl font-bold text-ink-900">AI 创业社区</h1>
          <p className="mt-2 text-sm text-ink-500">交流创业经验、技术实践与商业变现，找到同频的创客。</p>
        </div>
        {isLoggedIn ? (
          <Link href="/community/create" className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
            发布帖子 <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <Link href="/login?next=/community/create" className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
            登录后发布 <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      {!configured ? (
        <div className="mt-8 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>
            当前未配置 Supabase，列表展示的是示例数据，点赞/评论/发布等功能不可用。配置环境变量并执行 Migration 后即切换为真实数据，本站不会把示例当作已上线功能。
          </p>
        </div>
      ) : null}

      <div className="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="flex flex-col gap-3 sm:flex-row">
          <form onSubmit={submitSearch} className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="搜索帖子标题或摘要…"
              aria-label="搜索帖子"
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-brand-400 focus:bg-white"
            />
          </form>
          <div className="flex flex-wrap gap-2">
            {sortOptions.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => navigate({ sort: value, page: 1 })}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition",
                  (filters.sort ?? "latest") === value
                    ? "bg-brand-600 text-white"
                    : "bg-slate-100 text-ink-500 hover:bg-brand-50 hover:text-brand-700",
                )}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => navigate({ category: undefined, page: 1 })}
            className={cn("rounded-full px-3 py-1.5 text-xs font-medium transition", !filters.category ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-500 hover:bg-brand-50")}
          >
            全部分类
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => navigate({ category: category.slug, page: 1 })}
              className={cn("rounded-full px-3 py-1.5 text-xs font-medium transition", filters.category === category.slug ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-500 hover:bg-brand-50")}
            >
              {category.name}
            </button>
          ))}
        </div>

        {tags.length > 0 ? (
          <div className="border-t border-slate-100 pt-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-ink-500">按标签筛选</span>
              {tags.length > TAG_PREVIEW_COUNT ? (
                <button
                  type="button"
                  onClick={() => setTagsExpanded((value) => !value)}
                  className="text-xs text-ink-400 transition hover:text-brand-600"
                >
                  {tagsExpanded ? "收起" : `展开全部 ${tags.length} 个`}
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate({ tag: undefined, page: 1 })}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] transition",
                  !filters.tag
                    ? "bg-slate-100 text-ink-600"
                    : "bg-slate-50 text-ink-400 hover:bg-slate-100 hover:text-ink-600",
                )}
              >
                全部
              </button>
              {visibleTags.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => navigate({ tag: tag.slug, page: 1 })}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[11px] transition",
                    filters.tag === tag.slug
                      ? "bg-slate-100 text-ink-600"
                      : "bg-slate-50 text-ink-400 hover:bg-slate-100 hover:text-ink-600",
                  )}
                >
                  #{tag.name}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className="mt-6 flex items-center justify-between text-xs text-ink-400">
        <span>共 {initial.total} 篇帖子</span>
        {pending ? <span className="inline-flex items-center gap-1.5 text-brand-600"><Loader2 className="h-3.5 w-3.5 animate-spin" /> 加载中…</span> : null}
      </div>

      {pending ? (
        <div className="mt-4 grid gap-4">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white p-5">
              <div className="h-4 w-1/3 rounded bg-slate-100" />
              <div className="mt-4 h-5 w-4/5 rounded bg-slate-100" />
              <div className="mt-3 h-3 w-full rounded bg-slate-100" />
              <div className="mt-2 h-3 w-2/3 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : initial.items.length > 0 ? (
        <div className="mt-4 grid gap-4">
          {initial.items.map((post) => (
            <Link
              key={post.id}
              href={`/community/${post.id}`}
              className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift"
            >
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700">{post.category?.name ?? "社区讨论"}</span>
                {post.is_featured ? <span className="rounded-md bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700">精华</span> : null}
                {post.status === "pending" ? <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-ink-500">审核中</span> : null}
              </div>
              <h2 className="mt-3 text-base font-bold leading-6 text-ink-900 transition group-hover:text-brand-700">{post.title}</h2>
              <p className="mt-2 line-clamp-2 flex-1 text-sm leading-6 text-ink-500">{post.excerpt || post.content.slice(0, 120)}</p>
              {post.tags.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {post.tags.slice(0, 3).map((tag) => (
                    <span key={tag.id} className="rounded bg-slate-50 px-1.5 py-0.5 text-[11px] text-ink-400">#{tag.name}</span>
                  ))}
                </div>
              ) : null}
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-ink-400">
                <span className="flex items-center gap-2">
                  <UserAvatar src={post.author?.avatar_url} name={post.author?.display_name} size="sm" />
                  {post.author?.display_name ?? "匿名创客"} · {relativeTime(post.created_at)}
                </span>
                <span className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1"><Heart className="h-3.5 w-3.5" /> {formatCount(post.like_count)}</span>
                  <span className="inline-flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" /> {formatCount(post.comment_count)}</span>
                  <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {formatCount(post.view_count)}</span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 py-16 text-center">
          <Search className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-ink-700">没有找到匹配的帖子</p>
          <p className="mt-1 text-xs text-ink-400">换个关键词，或清除分类与标签筛选试试。</p>
          {isLoggedIn ? (
            <Link href="/community/create" className="mt-4 inline-block rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white">成为第一个发帖的人</Link>
          ) : null}
        </div>
      )}

      {initial.totalPages > 1 ? (
        <div className="mt-8 flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={initial.page <= 1 || pending}
            onClick={() => navigate({ page: initial.page - 1 })}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-ink-600 transition hover:border-brand-300 disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> 上一页
          </button>
          <span className="px-3 text-xs text-ink-500">第 {initial.page} / {initial.totalPages} 页</span>
          <button
            type="button"
            disabled={initial.page >= initial.totalPages || pending}
            onClick={() => navigate({ page: initial.page + 1 })}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-ink-600 transition hover:border-brand-300 disabled:opacity-40"
          >
            下一页 <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
