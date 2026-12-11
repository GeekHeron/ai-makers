import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PostEditor } from "@/components/community/post-editor";
import { ConfigRequired } from "@/components/community/config-required";
import { getCurrentSession } from "@/lib/auth/session";
import { demoCategories, demoTags } from "@/lib/data/demo-posts";
import { listCategories, listTags } from "@/lib/data/posts";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "发布帖子" };
export const dynamic = "force-dynamic";

export default async function CreatePostPage() {
  if (!isSupabaseConfigured()) {
    return <ConfigRequired title="发布帖子需要配置 Supabase" />;
  }

  const session = await getCurrentSession();
  if (!session) redirect("/login?next=/community/create");

  const supabase = await getSupabaseServerClient();
  const [categories, tags] = supabase
    ? await Promise.all([listCategories(supabase), listTags(supabase)])
    : [[], []];

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">GEEKFORGE Community</p>
      <h1 className="mt-2 text-3xl font-bold text-ink-900">发布帖子</h1>
      <p className="mb-8 mt-2 text-sm text-ink-500">分享你的经验与观点，让更多创客看到。</p>
      <PostEditor
        categories={categories.length > 0 ? categories : demoCategories}
        tags={tags.length > 0 ? tags : demoTags}
      />
    </main>
  );
}
