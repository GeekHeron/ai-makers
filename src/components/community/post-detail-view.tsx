"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bookmark, Check, Heart, Loader2, MessageCircle, Pencil, Send, Trash2, X } from "lucide-react";
import { MarkdownContent } from "@/components/community/markdown-content";
import { useToast } from "@/components/ui/toast-provider";
import { ReportButton } from "@/components/ui/report-button";
import { ShareButton } from "@/components/ui/share-button";
import type { CommunityPost, PostComment } from "@/types";
import { cn, formatCount } from "@/lib/utils";
import { UserAvatar } from "@/components/ui/user-avatar";

interface PostDetailViewProps {
  post: CommunityPost;
  comments: PostComment[];
  isLoggedIn: boolean;
  isOwner: boolean;
  isAdmin: boolean;
  configured: boolean;
}

function timeLabel(value: string): string {
  // 固定按北京时间渲染，避免服务端 UTC 与浏览器本地时区不一致导致 React 水合报错。
  const date = new Date(value);
  const beijing = new Date(date.getTime() + 8 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${beijing.getUTCFullYear()}年${beijing.getUTCMonth() + 1}月${beijing.getUTCDate()}日 ${pad(beijing.getUTCHours())}:${pad(beijing.getUTCMinutes())}`;
}

export function PostDetailView({ post, comments, isLoggedIn, isOwner, isAdmin, configured }: PostDetailViewProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [voted, setVoted] = useState(post.liked_by_me);
  const [likeCount, setLikeCount] = useState(post.like_count);
  const [bookmarked, setBookmarked] = useState(post.bookmarked_by_me);
  const [bookmarkCount, setBookmarkCount] = useState(post.bookmark_count);
  const [commentList, setCommentList] = useState(comments);
  const [commentText, setCommentText] = useState("");
  const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionPending, setActionPending] = useState<"vote" | "bookmark" | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function toggle(kind: "vote" | "bookmark") {
    if (!isLoggedIn) {
      toast("请先登录后再操作", "info");
      router.push(`/login?next=/community/${post.id}`);
      return;
    }
    setActionPending(kind);
    try {
      const response = await fetch(`/api/v1/posts/${post.id}/${kind}`, { method: "POST" });
      const result = (await response.json()) as {
        success: boolean;
        data?: { voted?: boolean; likeCount?: number; bookmarked?: boolean; bookmarkCount?: number };
        error?: { message: string };
        message?: string;
      };
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? result.message ?? "操作失败");
      if (kind === "vote") {
        setVoted(result.data?.voted ?? false);
        setLikeCount(result.data?.likeCount ?? likeCount);
      } else {
        setBookmarked(result.data?.bookmarked ?? false);
        setBookmarkCount(result.data?.bookmarkCount ?? bookmarkCount);
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : "操作失败", "info");
    } finally {
      setActionPending(null);
    }
  }

  async function submitComment(event: React.FormEvent) {
    event.preventDefault();
    if (!isLoggedIn) {
      router.push(`/login?next=/community/${post.id}`);
      return;
    }
    if (!commentText.trim()) return;
    setSubmitting(true);
    try {
      const response = await fetch(`/api/v1/posts/${post.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: commentText.trim(), parent_id: replyTo?.id ?? null }),
      });
      const result = (await response.json()) as {
        success: boolean;
        data?: { comment: PostComment };
        error?: { message: string };
        message?: string;
      };
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? result.message ?? "评论失败");
      if (result.data?.comment) setCommentList((current) => [...current, result.data!.comment!]);
      setCommentText("");
      setReplyTo(null);
      toast("评论已发布");
    } catch (error) {
      toast(error instanceof Error ? error.message : "评论失败", "info");
    } finally {
      setSubmitting(false);
    }
  }

  async function deletePost() {
    setDeleting(true);
    try {
      const response = await fetch(`/api/v1/posts/${post.id}`, { method: "DELETE" });
      const result = (await response.json()) as { success: boolean; error?: { message: string }; message?: string };
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? result.message ?? "删除失败");
      toast("帖子已删除");
      router.push("/community");
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "删除失败", "info");
      setDeleting(false);
      setDeleteOpen(false);
    }
  }

  const rootComments = commentList.filter((comment) => !comment.parent_id);
  const replies = commentList.filter((comment) => comment.parent_id);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link href="/community" className="inline-flex items-center gap-1.5 text-sm text-ink-500 transition hover:text-brand-700">
        <ArrowLeft className="h-4 w-4" /> 返回社区
      </Link>

      <article className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-700">{post.category?.name ?? "社区讨论"}</span>
          {post.is_featured ? <span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">精华内容</span> : null}
          {post.status !== "approved" ? (
            <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-ink-500">
              {post.status === "pending" ? "审核中 · 仅你可见" : post.status === "rejected" ? "未通过审核 · 仅你可见" : "已下架 · 仅你可见"}
            </span>
          ) : null}
        </div>

        <h1 className="mt-4 text-2xl font-bold leading-snug text-ink-900 sm:text-3xl">{post.title}</h1>
        {post.excerpt ? <p className="mt-3 text-base leading-7 text-ink-500">{post.excerpt}</p> : null}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
          <div className="flex items-center gap-3">
            <UserAvatar src={post.author?.avatar_url} name={post.author?.display_name} size="lg" />
            <div>
              <Link href={post.author ? `/u/${post.author.username}` : "#"} className="text-sm font-semibold text-ink-800 hover:text-brand-700">
                {post.author?.display_name ?? "匿名创客"} {post.author?.is_verified ? <Check className="ml-0.5 inline h-3.5 w-3.5 text-brand-600" /> : null}
              </Link>
              <p className="mt-0.5 text-xs text-ink-400">
                {timeLabel(post.created_at)} · {formatCount(post.view_count)} 次浏览
              </p>
            </div>
          </div>
          {isOwner || isAdmin ? (
            <div className="flex items-center gap-2">
              {isOwner ? (
                <Link href={`/community/${post.id}/edit`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-ink-600 transition hover:border-brand-300 hover:text-brand-700">
                  <Pencil className="h-3.5 w-3.5" /> 编辑
                </Link>
              ) : null}
              <button type="button" onClick={() => setDeleteOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-ink-600 transition hover:border-rose-300 hover:text-rose-600">
                <Trash2 className="h-3.5 w-3.5" /> 删除
              </button>
            </div>
          ) : null}
        </div>

        {post.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img loading="lazy" decoding="async" src={post.cover_url} alt={post.title} className="mt-6 max-h-80 w-full rounded-xl object-cover" />
        ) : null}

        <div className="mt-8">
          <MarkdownContent content={post.content} />
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-6">
          <button
            type="button"
            onClick={() => void toggle("vote")}
            disabled={actionPending !== null}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60",
              voted ? "border-rose-200 bg-rose-50 text-rose-600" : "border-slate-200 text-ink-600 hover:border-rose-200 hover:text-rose-600",
            )}
          >
            {actionPending === "vote" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Heart className={cn("h-4 w-4", voted && "fill-current")} />}
            点赞 {formatCount(likeCount)}
          </button>
          <button
            type="button"
            onClick={() => void toggle("bookmark")}
            disabled={actionPending !== null}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60",
              bookmarked ? "border-brand-200 bg-brand-50 text-brand-700" : "border-slate-200 text-ink-600 hover:border-brand-200 hover:text-brand-700",
            )}
          >
            {actionPending === "bookmark" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bookmark className={cn("h-4 w-4", bookmarked && "fill-current")} />}
            {bookmarked ? "已收藏" : "收藏"} {formatCount(bookmarkCount)}
          </button>
          <span className="inline-flex items-center gap-2 text-sm text-ink-400"><MessageCircle className="h-4 w-4" /> {commentList.length} 条评论</span>
          <ShareButton title={post.title} />
          {configured ? <ReportButton targetType="post" targetId={post.id} isLoggedIn={isLoggedIn} /> : null}
          {!configured ? <span className="ml-auto text-xs text-amber-700">未配置数据库，互动不会持久化</span> : null}
        </div>
      </article>

      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <h2 className="text-lg font-bold text-ink-900">评论 {commentList.length > 0 ? `(${commentList.length})` : ""}</h2>

        <form onSubmit={(event) => void submitComment(event)} className="mt-5">
          {replyTo ? (
            <div className="mb-2 flex items-center gap-2 rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-800">
              正在回复 @{replyTo.name}
              <button type="button" onClick={() => setReplyTo(null)} className="ml-auto text-brand-600 hover:text-brand-900"><X className="h-3.5 w-3.5" /></button>
            </div>
          ) : null}
          <textarea
            value={commentText}
            onChange={(event) => setCommentText(event.target.value)}
            maxLength={2000}
            rows={4}
            placeholder={isLoggedIn ? "分享你的看法，理性讨论…" : "登录后参与讨论"}
            className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-ink-900 outline-none transition focus:border-brand-400 focus:bg-white"
          />
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-ink-400">{commentText.length}/2000</span>
            <button
              type="submit"
              disabled={submitting || !commentText.trim() || post.status !== "approved"}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} 发表评论
            </button>
          </div>
          {post.status !== "approved" ? <p className="mt-2 text-xs text-amber-700">帖子通过审核后才可评论。</p> : null}
        </form>

        <div className="mt-8 space-y-5">
          {rootComments.map((comment) => (
            <CommentThread
              key={comment.id}
              comment={comment}
              replies={replies}
              onReply={(target) => setReplyTo({ id: target.id, name: target.author?.display_name ?? "创客" })}
              isLoggedIn={isLoggedIn}
              canReport={configured}
            />
          ))}
          {commentList.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-ink-400">还没有评论，来抢占沙发吧。</div>
          ) : null}
        </div>
      </section>

      {deleteOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-lift">
            <h3 className="text-lg font-bold text-ink-900">确认删除这篇帖子？</h3>
            <p className="mt-2 text-sm leading-6 text-ink-500">删除后帖子将不再公开展示，此操作不可撤销。</p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setDeleteOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-ink-600">取消</button>
              <button type="button" onClick={() => void deletePost()} disabled={deleting} className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60">
                {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} 确认删除
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function CommentThread({
  comment,
  replies,
  onReply,
  isLoggedIn,
  canReport,
  depth = 0,
}: {
  comment: PostComment;
  replies: PostComment[];
  onReply: (comment: PostComment) => void;
  isLoggedIn: boolean;
  canReport: boolean;
  depth?: number;
}) {
  const children = replies.filter((item) => item.parent_id === comment.id);
  return (
    <div>
      <CommentItem comment={comment} nested={depth > 0} onReply={() => onReply(comment)} isLoggedIn={isLoggedIn} canReport={canReport} />
      {children.length > 0 ? (
        <div className="mt-3 space-y-3">
          {children.map((child) => (
            <CommentThread key={child.id} comment={child} replies={replies} onReply={onReply} isLoggedIn={isLoggedIn} canReport={canReport} depth={depth + 1} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function CommentItem({ comment, nested, onReply, isLoggedIn, canReport }: { comment: PostComment; nested?: boolean; onReply: () => void; isLoggedIn: boolean; canReport: boolean }) {
  return (
    <div className={cn("rounded-xl border border-slate-100 bg-slate-50/60 p-4", nested && "ml-8 border-l-2 border-l-brand-200")}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <UserAvatar src={comment.author?.avatar_url} name={comment.author?.display_name} size="sm" className="h-7 w-7 text-xs" />
          <span className="text-sm font-semibold text-ink-800">{comment.author?.display_name ?? "匿名创客"}</span>
          <span className="text-xs text-ink-400">{timeLabel(comment.created_at)}</span>
        </div>
        <div className="flex items-center gap-3">
          {canReport && !comment.is_deleted ? <ReportButton targetType="comment" targetId={comment.id} isLoggedIn={isLoggedIn} compact /> : null}
          <button type="button" onClick={onReply} className="text-xs font-medium text-ink-400 transition hover:text-brand-700">回复</button>
        </div>
      </div>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-ink-700">
        {comment.is_deleted ? <span className="italic text-ink-400">该评论已删除</span> : comment.content}
      </p>
    </div>
  );
}
