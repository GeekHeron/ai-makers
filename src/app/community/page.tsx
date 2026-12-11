import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CommunityExplorer } from "@/components/community/community-explorer";
import { getCurrentSession } from "@/lib/auth/session";
import { demoCategories, demoTags, filterDemoPosts } from "@/lib/data/demo-posts";
import { listCategories, listPosts, listTags } from "@/lib/data/posts";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { postQuerySchema } from "@/lib/validations/post";
import type { CommunityPost, Paginated, PostCategoryRef } from "@/types";

export const metadata: Metadata = pageMetadata({
  title: "AI 创业社区 - 创客分享与经验交流",
  description: "最新讨论、创客分享、AI 技术教程与创业经验，来自一线创客的真实内容。",
  path: "/community",
  keywords: ["AI 创业社区", "创客分享", "创业经验"],
});


type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function CommunityPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const normalized: Record<string, string> = {};
  Object.entries(raw).forEach(([key, value]) => {
    const item = Array.isArray(value) ? value[0] : value;
    if (item) normalized[key] = item;
  });
  const parsed = postQuerySchema.safeParse(normalized);
  const filters = parsed.success ? parsed.data : {};

  const configured = isSupabaseConfigured();
  const session = configured ? await getCurrentSession() : null;

  let initial: Paginated<CommunityPost> = filterDemoPosts(filters);
  let categories: PostCategoryRef[] = demoCategories;
  let tags: PostCategoryRef[] = demoTags;

  if (configured) {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      try {
        initial = await listPosts(supabase, { ...filters, viewerId: session?.user.id ?? null });
        const [dbCategories, dbTags] = await Promise.all([listCategories(supabase), listTags(supabase)]);
        if (dbCategories.length > 0) categories = dbCategories;
        if (dbTags.length > 0) tags = dbTags;
      } catch (error) {
        console.error("[community] list failed", error);
      }
    }
  }

  return (
    <CommunityExplorer
      initial={initial}
      categories={categories}
      tags={tags}
      filters={filters}
      configured={configured}
      isLoggedIn={Boolean(session)}
    />
  );
}
