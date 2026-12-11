"use client";

import Link from "next/link";
import { useState } from "react";
import { Flame, Heart, MessageCircle, Sparkles } from "lucide-react";
import { displayName, formatNumber, relativeDate, useHomeData, type HomePost } from "@/lib/hooks/use-home-data";
import { UserAvatar } from "@/components/ui/user-avatar";
import { SectionHeading } from "@/components/ui/section-heading";
import { cn } from "@/lib/utils";

type Tab = "latest" | "share" | "tutorial" | "experience" | "updates" | "cases";

const tabs: { key: Tab; label: string }[] = [
  { key: "latest", label: "最新讨论" },
  { key: "share", label: "创客分享" },
  { key: "tutorial", label: "AI 技术教程" },
  { key: "experience", label: "创业经验" },
  { key: "updates", label: "产品更新" },
  { key: "cases", label: "成功案例" },
];

function matches(post: HomePost, tab: Tab): boolean {
  const text = `${post.category?.name ?? ""} ${post.title} ${post.excerpt ?? ""}`;
  if (tab === "latest") return true;
  if (tab === "share") return /分享|创业|创客/.test(text);
  if (tab === "tutorial") return /技术|教程|编程|智能体|工作流|实战/.test(text);
  if (tab === "experience") return /创业经验|复盘|经验|踩坑/.test(text);
  if (tab === "updates") return /产品|发布|更新|上线/.test(text);
  return /案例|变现|增长|成功|第一笔|收入/.test(text);
}

export function CommunitySection() {
  const [tab, setTab] = useState<Tab>("latest");
  const { data, loading } = useHomeData();
  const latest = data?.posts.latest ?? [];
  const hot = data?.posts.hot ?? [];
  const list = latest.filter((post) => matches(post, tab));

  return (
    <section className="border-y border-slate-200/70 bg-slate-50/70">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14">
        <SectionHeading
          eyebrow="Community feed"
          title="社区动态"
          description="最新讨论、创客分享、技术教程与创业经验，来自一线实践的真实内容。"
          href="/community"
          linkLabel="进入社区"
        />

        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
            <div className="flex gap-1 overflow-x-auto border-b border-slate-100 px-3">
              {tabs.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={cn(
                    "relative shrink-0 px-3 py-3 text-xs font-semibold transition",
                    tab === item.key ? "text-brand-700" : "text-ink-400 hover:text-ink-700",
                  )}
                >
                  {item.label}
                  {tab === item.key ? <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-brand-600" /> : null}
                </button>
              ))}
            </div>
            <ul>
              {list.length > 0 ? list.slice(0, 6).map((post) => {
                const author = displayName(post.author);
                return (
                  <li key={post.id} className="border-b border-slate-100 last:border-0">
                    <Link href={`/community/${post.id}`} className="group flex gap-3 px-4 py-3.5 transition hover:bg-brand-50/40">
                      <span className="mt-0.5"><UserAvatar src={post.author?.avatar_url} name={author} /></span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {post.category?.name ? (
                            <span className="rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-medium text-brand-700">{post.category.name}</span>
                          ) : null}
                          {post.is_featured ? (
                            <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                              <Sparkles className="h-2.5 w-2.5" /> 精华
                            </span>
                          ) : null}
                        </div>
                        <h3 className="mt-1 truncate text-sm font-semibold text-ink-900 transition group-hover:text-brand-700">{post.title}</h3>
                        {post.excerpt ? <p className="mt-0.5 line-clamp-1 text-xs leading-5 text-ink-500">{post.excerpt}</p> : null}
                        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ink-400">
                          <span>{author}</span>
                          <span>{relativeDate(post.created_at)}</span>
                          <span className="inline-flex items-center gap-1"><Heart className="h-3 w-3" /> {formatNumber(post.like_count)}</span>
                          <span className="inline-flex items-center gap-1"><MessageCircle className="h-3 w-3" /> {formatNumber(post.comment_count)}</span>
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              }) : (
                <li className="px-5 py-10 text-center text-sm text-ink-400">
                  {loading ? "加载中…" : "该分类下暂无公开内容，欢迎发布第一篇"}
                </li>
              )}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-orange-500" />
              <h3 className="text-sm font-bold text-ink-900">热议话题榜</h3>
            </div>
            <ol className="mt-4 space-y-3">
              {hot.length > 0 ? hot.slice(0, 5).map((post, index) => (
                <li key={post.id}>
                  <Link href={`/community/${post.id}`} className="group flex gap-2.5">
                    <span className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded text-[10px] font-bold",
                      index < 3 ? "bg-brand-600 text-white" : "bg-slate-100 text-ink-500",
                    )}>
                      {index + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="line-clamp-2 text-xs font-medium leading-5 text-ink-800 transition group-hover:text-brand-700">{post.title}</span>
                      <span className="mt-0.5 block text-[10px] text-ink-400">{formatNumber(post.like_count)} 赞 · {formatNumber(post.comment_count)} 评论</span>
                    </span>
                  </Link>
                </li>
              )) : (
                <li className="py-8 text-center text-xs text-ink-400">{loading ? "加载中…" : "暂无数据"}</li>
              )}
            </ol>
            <Link href="/community/create" className="mt-4 flex items-center justify-center gap-1.5 rounded-lg bg-brand-50 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-100">
              分享我的经验 →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
