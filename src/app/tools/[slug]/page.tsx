import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ToolDetailView } from "@/components/tools/tool-detail-view";
import { getCurrentSession } from "@/lib/auth/session";
import { demoToolReviews, demoTools, toDemoTool } from "@/lib/data/demo-catalog";
import { getToolBySlug, listSimilarTools, listToolReviews } from "@/lib/data/tools";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { aiTools } from "@/lib/data/seed";
import type { AiToolDetail, ToolReview } from "@/types";
import { breadcrumbJsonLd, pageMetadata, toolJsonLd } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";

export function generateStaticParams() {
  return aiTools.map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  let tool: AiToolDetail | null = null;
  if (isSupabaseConfigured()) {
    const supabase = await getSupabaseServerClient();
    if (supabase) tool = await getToolBySlug(supabase, slug).catch(() => null);
  }
  if (!tool) {
    const index = aiTools.findIndex((item) => item.slug === slug);
    const seed = index >= 0 ? aiTools[index] : undefined;
    if (!seed) return { title: "AI 工具详情" };
    tool = toDemoTool(seed, index);
  }
  return pageMetadata({
    title: `${tool.name} - AI 工具详情与官网`,
    description: `${tool.description.slice(0, 140)}。在 GEEKFORGE 查看 ${tool.name} 的分类、定价、评分与真实用户评价。`,
    path: `/tools/${slug}`,
    keywords: [tool.name, tool.category?.name ?? "AI 工具", "AI 工具大全", "AI 工具推荐", "独立开发者"],
  });
}

export default async function ToolDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const configured = isSupabaseConfigured();
  const session = configured ? await getCurrentSession() : null;

  let tool: AiToolDetail | null = null;
  let reviews: ToolReview[] = [];
  let similar: AiToolDetail[] = [];

  if (configured) {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      try {
        tool = await getToolBySlug(supabase, slug, session?.user.id ?? null);
        if (tool) {
          reviews = await listToolReviews(supabase, tool.id);
          similar = await listSimilarTools(supabase, tool).catch(() => []);
        }
      } catch (error) {
        console.error("[tool detail] failed", error);
      }
    }
  }

  if (!tool) {
    const index = aiTools.findIndex((item) => item.slug === slug);
    const seed = index >= 0 ? aiTools[index] : undefined;
    if (!seed) notFound();
    tool = toDemoTool(seed, index);
    reviews = demoToolReviews.filter((review) => review.tool_id === tool?.id);
    similar = demoTools.filter((item) => item.id !== tool?.id && item.category?.id === tool?.category?.id).slice(0, 4);
    if (similar.length === 0) similar = demoTools.filter((item) => item.id !== tool?.id).slice(0, 4);
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toolJsonLd({ name: tool.name, description: tool.description, website_url: tool.website_url, logo_url: tool.logo_url, rating: tool.rating, review_count: tool.review_count, path: `/tools/${slug}` }) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd([{ name: "AI 工具导航", path: "/tools" }, { name: tool.name, path: `/tools/${slug}` }]) }} />
      <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ name: "AI 工具导航", href: "/tools" }, { name: tool.name }]} />
      </div>
      <ToolDetailView
        tool={tool}
      reviews={reviews}
      similar={similar}
      configured={configured}
        isLoggedIn={Boolean(session)}
      />
    </>
  );
}
