"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Heart,
  Loader2,
  MessageCircle,
  Pencil,
  PlayCircle,
  Share2,
  Sparkles,
  Star,
  Target,
} from "lucide-react";
import type { ProductComment, ProductDetail, ProductUpdate } from "@/types";
import { cn, formatCount } from "@/lib/utils";
import { MarkdownContent } from "@/components/community/markdown-content";
import { useToast } from "@/components/ui/toast-provider";
import { UserAvatar } from "@/components/ui/user-avatar";
import { ReportButton } from "@/components/ui/report-button";

interface ProductDetailViewProps {
  product: ProductDetail;
  comments: ProductComment[];
  updates: ProductUpdate[];
  v2: boolean;
  configured: boolean;
  isLoggedIn: boolean;
  isOwner: boolean;
}

function relativeTime(value: string): string {
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  return new Date(value).toLocaleDateString("zh-CN");
}

function videoEmbed(url: string | null): { kind: "iframe"; src: string } | { kind: "link" } {
  if (!url) return { kind: "link" };
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1).replace(/[^a-zA-Z0-9_-]/g, "");
      if (id) return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}` };
    }
    if (host.endsWith("youtube.com")) {
      const id = parsed.searchParams.get("v");
      if (id && /^[a-zA-Z0-9_-]+$/.test(id)) return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}` };
    }
    if (host.endsWith("bilibili.com")) {
      const match = parsed.pathname.match(/\/video\/(BV[a-zA-Z0-9]+)/);
      if (match) return { kind: "iframe", src: `https://player.bilibili.com/player.html?bvid=${match[1]}` };
    }
  } catch {
    return { kind: "link" };
  }
  return { kind: "link" };
}

function CommentNode({
  comment,
  replies,
  onReply,
}: {
  comment: ProductComment;
  replies: ProductComment[];
  onReply: (name: string) => void;
}) {
  return (
    <div>
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <UserAvatar src={comment.author?.avatar_url} name={comment.author?.display_name} size="sm" className="h-7 w-7 text-[11px]" />
            <span className="text-sm font-semibold text-ink-800">{comment.author?.display_name ?? "匿名创客"}</span>
            {comment.author?.is_verified ? <Star className="h-3.5 w-3.5 fill-brand-500 text-brand-500" /> : null}
          </span>
          <span className="text-xs text-ink-400">{relativeTime(comment.created_at)}</span>
        </div>
        <p className="mt-2 text-sm leading-6 text-ink-600">{comment.content}</p>
        <button type="button" onClick={() => onReply(comment.author?.display_name ?? "创客")} className="mt-2 text-xs font-medium text-ink-400 transition hover:text-brand-600">回复</button>
      </div>
      {replies.length > 0 ? (
        <div className="ml-6 mt-3 space-y-3 border-l-2 border-slate-100 pl-4">
          {replies.map((reply) => <CommentNode key={reply.id} comment={reply} replies={[]} onReply={onReply} />)}
        </div>
      ) : null}
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
      <h2 className="text-base font-bold text-ink-900">{title}</h2>
      <div className="mt-3 text-sm leading-7 text-ink-600">{children}</div>
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-lg border border-dashed border-slate-200 px-3 py-2 text-xs text-ink-400">{text}</p>;
}

export function ProductDetailView({
  product: initial,
  comments: initialComments,
  updates: initialUpdates,
  v2,
  configured,
  isLoggedIn,
  isOwner,
}: ProductDetailViewProps) {
  const { toast } = useToast();
  const [product, setProduct] = useState(initial);
  const [comments, setComments] = useState(initialComments);
  const [updates, setUpdates] = useState(initialUpdates);
  const [content, setContent] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [parentId, setParentId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [voting, setVoting] = useState(false);
  const [faving, setFaving] = useState(false);
  const [updateTitle, setUpdateTitle] = useState("");
  const [updateVersion, setUpdateVersion] = useState("");
  const [updateContent, setUpdateContent] = useState("");
  const [postingUpdate, setPostingUpdate] = useState(false);

  const embed = videoEmbed(product.video_url);
  const screenshots = product.screenshots ?? [];
  const features = product.features ?? [];
  const useCases = product.use_cases ?? [];

  async function toggleVote() {
    if (!configured) return toast("配置 Supabase 后可点赞产品", "info");
    if (!isLoggedIn) return toast("请先登录后再点赞", "info");
    setVoting(true);
    try {
      const response = await fetch(`/api/v1/products/${product.id}/vote`, { method: "POST" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "操作失败");
      setProduct((current) => ({ ...current, voted_by_me: result.data.voted, vote_count: result.data.voteCount }));
      toast(result.message);
    } catch (error) {
      toast(error instanceof Error ? error.message : "操作失败", "info");
    } finally {
      setVoting(false);
    }
  }

  async function toggleFavorite() {
    if (!configured) return toast("配置 Supabase 后可收藏产品", "info");
    if (!isLoggedIn) return toast("请先登录后再收藏", "info");
    setFaving(true);
    try {
      const response = await fetch(`/api/v1/products/${product.id}/favorite`, { method: "POST" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "操作失败");
      setProduct((current) => ({ ...current, favorited_by_me: result.data.favorited, favorite_count: result.data.favoriteCount }));
      toast(result.message);
    } catch (error) {
      toast(error instanceof Error ? error.message : "操作失败", "info");
    } finally {
      setFaving(false);
    }
  }

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, url });
        return;
      } catch {
        // 用户取消分享时回退为复制链接。
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast("产品链接已复制", "info");
    } catch {
      toast("复制失败，请手动复制地址栏链接", "info");
    }
  }

  async function submitComment(event: React.FormEvent) {
    event.preventDefault();
    if (!configured) return toast("配置 Supabase 后可评论", "info");
    if (!isLoggedIn) return toast("请先登录后再评论", "info");
    if (content.trim().length < 1) return toast("评论内容不能为空", "info");
    setSubmitting(true);
    try {
      const response = await fetch(`/api/v1/products/${product.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.trim(), parent_id: parentId }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "提交失败");
      setComments((current) => [...current, result.data.comment]);
      setContent("");
      setReplyTo(null);
      setParentId(null);
      toast(result.message);
    } catch (error) {
      toast(error instanceof Error ? error.message : "提交失败", "info");
    } finally {
      setSubmitting(false);
    }
  }

  async function submitUpdate(event: React.FormEvent) {
    event.preventDefault();
    if (updateTitle.trim().length < 1 || updateContent.trim().length < 1) {
      return toast("请填写更新标题和内容", "info");
    }
    setPostingUpdate(true);
    try {
      const response = await fetch(`/api/v1/products/${product.id}/updates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version: updateVersion.trim() || null, title: updateTitle.trim(), content: updateContent.trim() }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "发布失败");
      setUpdates((current) => [result.data.update, ...current]);
      setUpdateTitle("");
      setUpdateVersion("");
      setUpdateContent("");
      toast(result.message);
    } catch (error) {
      toast(error instanceof Error ? error.message : "发布失败", "info");
    } finally {
      setPostingUpdate(false);
    }
  }

  const rootComments = comments.filter((comment) => comment.parent_id === null);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between gap-3">
        <Link href="/products" className="inline-flex items-center gap-1.5 text-sm text-ink-500 transition hover:text-brand-600">
          <ArrowLeft className="h-4 w-4" /> 返回产品列表
        </Link>
        {isOwner ? (
          <Link href={`/products/${product.slug}/edit`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-ink-600 transition hover:border-brand-300 hover:text-brand-700">
            <Pencil className="h-3.5 w-3.5" /> 编辑产品
          </Link>
        ) : null}
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="relative flex h-48 items-center justify-center bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 sm:h-60">
          {product.cover_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img loading="lazy" decoding="async" src={product.cover_url} alt={product.name} className="h-full w-full object-cover" />
          ) : (
            <span className="text-6xl font-bold text-white/90">{product.name.slice(0, 1)}</span>
          )}
          {product.status !== "approved" ? (
            <span className="absolute right-4 top-4 rounded-md bg-white/90 px-2.5 py-1 text-xs font-semibold text-amber-700">审核中 · 仅自己可见</span>
          ) : null}
          {product.logo_url ? (
            <span className="absolute -bottom-6 left-6 h-16 w-16 overflow-hidden rounded-xl border-4 border-white bg-white shadow-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img loading="lazy" decoding="async" src={product.logo_url} alt="" className="h-full w-full object-cover" />
            </span>
          ) : null}
        </div>
        <div className="p-6 pt-10 sm:p-8 sm:pt-12">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/products?category=${encodeURIComponent(product.category)}`} className="rounded-md bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-100">{product.category}</Link>
            {product.is_featured ? <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700"><Sparkles className="h-3 w-3" /> 精选</span> : null}
            {product.tags.map((tag) => <span key={tag} className="rounded bg-slate-50 px-2 py-1 text-[11px] text-ink-500">#{tag}</span>)}
          </div>
          <h1 className="mt-3 text-3xl font-bold text-ink-900">{product.name}</h1>
          <p className="mt-3 text-base leading-7 text-ink-600">{product.description}</p>

          <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-5">
            <div className="flex items-center gap-2">
              <UserAvatar src={product.owner?.avatar_url} name={product.owner?.display_name} />
              <div>
                <Link
                  href={product.owner?.username ? `/u/${product.owner.username}` : "#"}
                  className="text-sm font-semibold text-ink-800 transition hover:text-brand-700"
                >
                  {product.owner?.display_name ?? "匿名创客"}
                  {product.owner?.is_verified ? <Star className="ml-1 inline h-3 w-3 fill-brand-500 text-brand-500" /> : null}
                </Link>
                <p className="text-xs text-ink-400">开发者 · 查看主页</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-ink-400">
              <span>{formatCount(product.vote_count)} 赞</span>
              <span>{formatCount(product.favorite_count ?? 0)} 收藏</span>
              <span>{formatCount(product.comment_count)} 评论</span>
              <span>{formatCount(product.view_count)} 浏览</span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleVote}
              disabled={voting}
              className={cn("inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition disabled:opacity-50", product.voted_by_me ? "border-rose-200 bg-rose-50 text-rose-600" : "border-slate-200 text-ink-600 hover:border-rose-300 hover:text-rose-600")}
            >
              {voting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Heart className={cn("h-4 w-4", product.voted_by_me && "fill-rose-500")} />}
              {formatCount(product.vote_count)}
            </button>
            <button
              type="button"
              onClick={toggleFavorite}
              disabled={faving}
              className={cn("inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition disabled:opacity-50", product.favorited_by_me ? "border-brand-200 bg-brand-50 text-brand-700" : "border-slate-200 text-ink-600 hover:border-brand-300 hover:text-brand-700")}
            >
              {faving ? <Loader2 className="h-4 w-4 animate-spin" /> : product.favorited_by_me ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
              {product.favorited_by_me ? "已收藏" : "收藏"}
            </button>
            <button type="button" onClick={share} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-ink-600 transition hover:border-brand-300 hover:text-brand-700">
              <Share2 className="h-4 w-4" /> 分享
            </button>
            <ReportButton targetType="product" targetId={product.id} isLoggedIn={isLoggedIn} compact />
            {product.website_url ? (
              <a href={product.website_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700">
                产品官网 <ExternalLink className="h-4 w-4" />
              </a>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-xl border border-dashed border-slate-200 px-4 py-2 text-sm text-ink-400">产品官网待补充</span>
            )}
          </div>
        </div>
      </div>

      {!configured ? (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
          当前展示示例数据。点赞、评论、收藏等互动需配置 Supabase 并执行 0001、0002、0008 Migration 后启用。
        </div>
      ) : null}

      <Panel title="产品截图">
        {screenshots.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {screenshots.map((url, index) => (
              <a key={`${url}-${index}`} href={url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl border border-slate-200 transition hover:border-brand-300">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img loading="lazy" decoding="async" src={url} alt={`${product.name} 截图 ${index + 1}`} className="h-44 w-full object-cover" />
              </a>
            ))}
          </div>
        ) : <Empty text="暂无截图。执行 0008 迁移后，开发者可在编辑页上传。" />}
      </Panel>

      <Panel title="产品演示">
        {embed.kind === "iframe" ? (
          <div className="aspect-video overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            <iframe src={embed.src} title={`${product.name} 演示视频`} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture" allowFullScreen />
          </div>
        ) : product.video_url ? (
          <a href={product.video_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-brand-700 transition hover:border-brand-300">
            <PlayCircle className="h-4 w-4" /> 观看演示视频 <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : <Empty text="暂无演示视频。" />}
      </Panel>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <Panel title="核心功能">
          {features.length > 0 ? (
            <ul className="space-y-2">
              {features.map((item) => <li key={item} className="flex gap-2 text-sm"><Sparkles className="mt-1.5 h-3.5 w-3.5 shrink-0 text-brand-600" /> {item}</li>)}
            </ul>
          ) : <Empty text="核心功能待开发者补充。" />}
        </Panel>
        <Panel title="使用场景">
          {useCases.length > 0 ? (
            <ul className="space-y-2">
              {useCases.map((item) => <li key={item} className="flex gap-2 text-sm"><Target className="mt-1.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /> {item}</li>)}
            </ul>
          ) : <Empty text="使用场景待开发者补充。" />}
        </Panel>
      </div>

      <Panel title="开发者介绍">
        <div className="flex items-start gap-3">
          <UserAvatar src={product.owner?.avatar_url} name={product.owner?.display_name} className="h-11 w-11" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink-900">{product.owner?.display_name ?? "匿名创客"}</p>
            <p className="mt-1 text-sm text-ink-600">{product.owner?.bio || "该开发者尚未填写简介。"}</p>
            {product.owner?.username ? (
              <Link href={`/u/${product.owner.username}`} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700">
                查看开发者主页 <ExternalLink className="h-3 w-3" />
              </Link>
            ) : null}
          </div>
        </div>
      </Panel>

      {product.content ? (
        <Panel title="产品介绍">
          <MarkdownContent content={product.content} />
        </Panel>
      ) : null}

      <Panel title="更新记录">
        {!v2 ? (
          <Empty text="更新日志需执行 0008 迁移后启用。" />
        ) : (
          <>
            {isOwner ? (
              <form onSubmit={submitUpdate} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
                  <input value={updateVersion} onChange={(event) => setUpdateVersion(event.target.value)} maxLength={30} placeholder="版本号 v1.1" className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-brand-400" />
                  <input value={updateTitle} onChange={(event) => setUpdateTitle(event.target.value)} maxLength={80} placeholder="更新标题" className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-brand-400" />
                </div>
                <textarea value={updateContent} onChange={(event) => setUpdateContent(event.target.value)} rows={3} maxLength={5000} placeholder="这次更新了什么？" className="mt-3 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm outline-none focus:border-brand-400" />
                <button type="submit" disabled={postingUpdate} className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50">
                  {postingUpdate ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} 发布更新记录
                </button>
              </form>
            ) : null}
            <div className="mt-4 space-y-3">
              {updates.length > 0 ? updates.map((item) => (
                <div key={item.id} className="rounded-xl border border-slate-100 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {item.version ? <span className="rounded bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">{item.version}</span> : null}
                      <span className="text-sm font-semibold text-ink-900">{item.title}</span>
                    </div>
                    <span className="text-[11px] text-ink-400">{relativeTime(item.created_at)}</span>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink-600">{item.content}</p>
                </div>
              )) : <Empty text="还没有更新记录。" />}
            </div>
          </>
        )}
      </Panel>

      <section className="mt-8">
        <h2 className="flex items-center gap-2 text-xl font-bold text-ink-900">
          <MessageCircle className="h-5 w-5 text-brand-600" /> 用户评价 <span className="text-sm font-normal text-ink-400">({comments.length})</span>
        </h2>
        <form onSubmit={submitComment} className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          {replyTo ? (
            <div className="mb-2 flex items-center gap-2 text-xs text-ink-500">
              回复 <strong className="text-brand-700">{replyTo}</strong>
              <button type="button" onClick={() => { setReplyTo(null); setParentId(null); }} className="text-ink-400 hover:text-ink-700">取消</button>
            </div>
          ) : null}
          <textarea value={content} onChange={(event) => setContent(event.target.value)} rows={3} maxLength={2000} placeholder="说说你对这个产品的看法…" className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-brand-400 focus:bg-white" />
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-ink-400">{content.length} / 2000</span>
            <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null} 发布评论
            </button>
          </div>
        </form>
        <div className="mt-6 space-y-4">
          {rootComments.length > 0 ? rootComments.map((comment) => (
            <CommentNode
              key={comment.id}
              comment={comment}
              replies={comments.filter((reply) => reply.parent_id === comment.id)}
              onReply={(name) => { setReplyTo(name); setParentId(comment.id); }}
            />
          )) : <div className="rounded-2xl border border-dashed border-slate-300 py-12 text-center text-sm text-ink-400">还没有评论，来说说你的看法吧。</div>}
        </div>
      </section>
    </div>
  );
}
