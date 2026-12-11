"use client";

import Link from "next/link";
import { ArrowUpRight, ExternalLink, Heart, Plus } from "lucide-react";
import { displayName, formatNumber, relativeDate, useHomeData } from "@/lib/hooks/use-home-data";
import { UserAvatar } from "@/components/ui/user-avatar";
import { SectionHeading } from "@/components/ui/section-heading";

export function ProductsSection() {
  const { data, loading } = useHomeData();
  const products = data?.products ?? [];

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14">
      <SectionHeading
        eyebrow="Launched on GEEKFORGE"
        title="AI 产品发布"
        description="独立开发者正在打造的真实产品：从想法到上线，在这里获得第一批用户与反馈。"
        href="/products"
        linkLabel="查看全部"
      />

      <div className="mb-4 flex justify-end">
        <Link
          href="/products/create"
          className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-100"
        >
          <Plus className="h-3.5 w-3.5" /> 发布我的产品
        </Link>
      </div>

      {products.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {products.map((product) => {
            const owner = displayName(product.owner);
            return (
              <article key={product.id} className="group rounded-xl border border-slate-200 bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-500 to-indigo-600 text-base font-bold text-white">
                    {product.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img loading="lazy" decoding="async" src={product.logo_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      product.name.slice(0, 1).toUpperCase()
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Link href={`/products/${product.slug}`} className="truncate text-sm font-bold text-ink-900 transition group-hover:text-brand-700">
                        {product.name}
                      </Link>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-400 transition group-hover:text-brand-600" />
                    </div>
                    <p className="mt-0.5 text-[11px] text-ink-400">{product.category || "未分类"}</p>
                  </div>
                  {product.website_url ? (
                    <a
                      href={product.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`访问 ${product.name}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-ink-400 transition hover:border-brand-300 hover:text-brand-600"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                </div>

                <p className="mt-3 line-clamp-2 text-xs leading-5 text-ink-500">{product.description}</p>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-[11px] text-ink-500">
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <UserAvatar src={product.owner?.avatar_url} name={owner} size="sm" className="h-5 w-5 text-[10px]" />
                    <span className="truncate">{owner}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                    <Heart className="h-3 w-3 fill-current" /> {formatNumber(product.vote_count)}
                  </span>
                  <span>{relativeDate(product.created_at)}</span>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-300 py-12 text-center text-sm text-ink-400">
          {loading ? "加载中…" : "暂时没有已审核的产品，欢迎成为第一个发布者"}
        </p>
      )}
    </section>
  );
}
