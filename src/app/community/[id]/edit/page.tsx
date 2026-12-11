import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PostEditor } from "@/components/community/post-editor";
import { ConfigRequired } from "@/components/community/config-required";
import { getCurrentSession, isPrivileged } from "@/lib/auth/session";
import { demoCategories, demoTags } from "@/lib/data/demo-posts";
import { getPostById, listCategories, listTags } from "@/lib/data/posts";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "编辑帖子" };
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export default async function EditPostPage({ params }: Context) {
  const { id } = await params;
  if (!isSupabaseConfigured()) {
    return <ConfigRequired title="编辑帖子需要配置 Supabase" />;
  }

  const session = await getCurrentSession();
  if (!session) redirect(`/login?next=/community/${id}/edit`);

  const supabase = await getSupabaseServerClient();
  if (!supabase) notFound();

  const post = await getPostById(supabase, id, session.user.id);
  if (!post) notFound();
  if (post.author_id !== session.user.id && !isPrivileged(session.profile)) notFound();

  const [categories, tags] = await Promise.all([listCategories(supabase), listTags(supabase)]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">GEEKFORGE Community</p>
      <h1 className="mt-2 text-3xl font-bold text-ink-900">编辑帖子</h1>
      <p className="mb-8 mt-2 text-sm text-ink-500">修改标题或正文后，帖子将重新进入审核队列。</p>
      <PostEditor
        initial={post}
        categories={categories.length > 0 ? categories : demoCategories}
        tags={tags.length > 0 ? tags : demoTags}
      />
    </main>
  );
}
