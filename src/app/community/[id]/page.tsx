import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostDetailView } from "@/components/community/post-detail-view";
import { getCurrentSession, isPrivileged } from "@/lib/auth/session";
import { demoComments, toDemoPost } from "@/lib/data/demo-posts";
import { getPostById, listComments } from "@/lib/data/posts";
import { posts as seedPosts } from "@/lib/data/seed";
import { getSupabaseAdminClient, getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { CommunityPost, PostComment } from "@/types";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

async function resolvePost(id: string): Promise<{ post: CommunityPost | null; comments: PostComment[] }> {
  const configured = isSupabaseConfigured();
  if (configured && /^[0-9a-f-]{36}$/i.test(id)) {
    const session = await getCurrentSession();
    const supabase = await getSupabaseServerClient();
    if (!supabase) return { post: null, comments: [] };
    const post = await getPostById(supabase, id, session?.user.id ?? null);
    if (!post) return { post: null, comments: [] };
    return { post, comments: await listComments(supabase, id) };
  }

  const index = seedPosts.findIndex((item) => item.id === id);
  const seed = seedPosts[index];
  if (!seed) return { post: null, comments: [] };
  return { post: toDemoPost(seed, index), comments: demoComments(id) };
}

export async function generateMetadata({ params }: Context): Promise<Metadata> {
  const { id } = await params;
  const { post } = await resolvePost(id);
  const title = post?.title ?? "帖子详情 | GEEKFORGE";
  const description = post?.excerpt ?? "GEEKFORGE 创业社区帖子详情";
  return {
    title,
    description,
    alternates: { canonical: `/community/${id}` },
    openGraph: {
      title,
      description,
      url: `/community/${id}`,
      siteName: "GEEKFORGE · 苍鹭创客空间",
      type: "article",
      images: [{ url: "/og-image.png", width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og-image.png"],
    },
  };
}

export default async function PostDetailPage({ params }: Context) {
  const { id } = await params;
  const configured = isSupabaseConfigured();
  const session = configured ? await getCurrentSession() : null;
  const resolved = await resolvePost(id);
  if (!resolved.post) notFound();
  let post = resolved.post;
  const comments = resolved.comments;

  // 页面直读数据库，不走 /api/v1/posts/[id]，因此在这里可信地累加浏览数。
  const admin = getSupabaseAdminClient();
  if (admin && configured) {
    await admin.from("posts").update({ view_count: post.view_count + 1 }).eq("id", post.id);
    post = { ...post, view_count: post.view_count + 1 };
  }

  return (
    <PostDetailView
      post={post}
      comments={comments}
      configured={configured}
      isLoggedIn={Boolean(session)}
      isOwner={Boolean(session && session.user.id === post.author_id)}
      isAdmin={isPrivileged(session?.profile ?? null)}
    />
  );
}
