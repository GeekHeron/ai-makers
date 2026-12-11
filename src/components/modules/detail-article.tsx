import Link from "next/link";
import { ArrowLeft, ArrowUpRight, CalendarDays, ExternalLink, Heart, MessageCircle, Sparkles, UserRound } from "lucide-react";
import type { ReactNode } from "react";

interface DetailArticleProps {
  backHref: string;
  backLabel: string;
  badge: string;
  title: string;
  summary: string;
  meta: { label: string; value: string }[];
  tags?: string[];
  actions?: ReactNode;
  body: string[];
  footnote: string;
  externalUrl?: string;
}

export function DetailArticle({ backHref, backLabel, badge, title, summary, meta, tags = [], actions, body, footnote, externalUrl }: DetailArticleProps) {
  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm text-ink-500 transition hover:text-brand-700">
        <ArrowLeft className="h-4 w-4" /> 返回{backLabel}
      </Link>

      <header className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <span className="inline-block rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">{badge}</span>
        <h1 className="mt-4 text-2xl font-bold leading-9 text-ink-900 sm:text-3xl">{title}</h1>
        <p className="mt-3 text-base leading-7 text-ink-500">{summary}</p>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-100 pt-5 text-xs text-ink-500">
          {meta.map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1.5">
              <span className="text-ink-400">{item.label}：</span>
              <span className="font-medium text-ink-700">{item.value}</span>
            </span>
          ))}
        </div>
        {tags.length ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {tags.map((tag) => <span key={tag} className="rounded-md bg-slate-100 px-2 py-1 text-xs text-ink-500">#{tag}</span>)}
          </div>
        ) : null}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {externalUrl ? (
            <a href={externalUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
              访问官网 <ExternalLink className="h-4 w-4" />
            </a>
          ) : null}
          {actions}
          <span className="inline-flex items-center gap-1.5 text-xs text-ink-400"><Heart className="h-4 w-4" /> 点赞</span>
          <span className="inline-flex items-center gap-1.5 text-xs text-ink-400"><MessageCircle className="h-4 w-4" /> 评论</span>
        </div>
      </header>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <h2 className="text-lg font-bold text-ink-900">详细介绍</h2>
        <div className="mt-4 space-y-4 text-sm leading-7 text-ink-700">
          {body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </div>
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-3 text-xs leading-5 text-brand-900">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
        <p>{footnote}</p>
      </div>

      <div className="mt-8 flex flex-wrap gap-4 text-xs text-ink-400">
        <span className="inline-flex items-center gap-1"><UserRound className="h-3.5 w-3.5" /> 内容由社区用户贡献</span>
        <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> 示例数据用于预览</span>
        <Link href="/search" className="inline-flex items-center gap-1 text-brand-600 hover:text-brand-700">发现更多内容 <ArrowUpRight className="h-3.5 w-3.5" /></Link>
      </div>
    </article>
  );
}
