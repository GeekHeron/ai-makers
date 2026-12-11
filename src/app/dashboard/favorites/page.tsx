import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Bookmark } from "lucide-react";
import { ConfigNotice } from "@/components/dashboard/config-notice";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getCurrentSession } from "@/lib/auth/session";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { CommunityPost } from "@/types";

export const metadata: Metadata = { title: "我的收藏" };
export const dynamic = "force-dynamic";

export default async function FavoritesPage() {
  if (!isSupabaseConfigured()) return <ConfigNotice />;
  const session = await getCurrentSession();
  if (!session) redirect("/login?next=%2Fdashboard%2Ffavorites");
  if (!session.profile) return <ConfigNotice />;

  const supabase = await getSupabaseServerClient();
  if (!supabase) return <ConfigNotice />;

  const { data: bookmarks } = await supabase
    .from("bookmarks")
    .select("target_id, created_at")
    .eq("user_id", session.user.id)
    .eq("target_type", "post")
    .order("created_at", { ascending: false })
    .limit(50);

  const ids = (bookmarks ?? []).map((item) => item.target_id);
  const { data: posts } = ids.length > 0
    ? await supabase
        .from("posts")
        .select("id, title, excerpt, like_count, comment_count, category:categories(name), author:profiles(display_name)")
        .in("id", ids)
        .eq("status", "approved")
        .is("deleted_at", null)
    : { data: [] as CommunityPost[] };

  const { data: favoriteTools } = await supabase
    .from("tool_favorites")
    .select("tool_id, created_at, tool:ai_tools(id, name, slug, description, status)")
    .eq("user_id", session.user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const { data: votedProducts } = await supabase
    .from("product_votes")
    .select("product_id, created_at, product:products(id, name, slug, description, status, deleted_at)")
    .eq("user_id", session.user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <DashboardShell
      user={{
        displayName: session.profile.display_name,
        username: session.profile.username,
        avatarUrl: session.profile.avatar_url,
        role: session.profile.role,
        email: session.user.email ?? null,
      }}
    >
      <h1 className="text-2xl font-bold text-ink-900">我的收藏</h1>
      <p className="mt-1 text-sm text-ink-500">你收藏的社区帖子，最多展示最近 50 条。</p>

      {posts && posts.length > 0 ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {posts.map((post) => {
            const category = Array.isArray(post.category) ? post.category[0] : post.category;
            const author = Array.isArray(post.author) ? post.author[0] : post.author;
            return (
              <Link
                key={post.id}
                href={`/community/${post.id}`}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift"
              >
                <span className="rounded-md bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700">
                  {category?.name ?? "社区讨论"}
                </span>
                <h2 className="mt-3 text-sm font-bold text-ink-900 transition group-hover:text-brand-700">{post.title}</h2>
                <p className="mt-2 line-clamp-2 text-xs leading-5 text-ink-500">{post.excerpt ?? ""}</p>
                <p className="mt-4 text-xs text-ink-400">{author?.display_name ?? "创客"} · {post.like_count} 点赞</p>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <Bookmark className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-ink-700">还没有收藏帖子</p>
          <Link href="/community" className="mt-3 inline-block text-xs font-semibold text-brand-600">去社区逛逛 →</Link>
        </div>
      )}

      <h2 className="mt-10 text-lg font-bold text-ink-900">收藏的 AI 工具</h2>
      {(favoriteTools ?? []).length > 0 ? (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {favoriteTools!.map((item) => {
            const tool = Array.isArray(item.tool) ? item.tool[0] : item.tool;
            if (!tool || tool.status !== "approved") return null;
            return (
              <Link key={item.tool_id} href={`/tools/${tool.slug}`} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200">
                <h3 className="text-sm font-bold text-ink-900 transition group-hover:text-brand-700">{tool.name}</h3>
                <p className="mt-2 line-clamp-2 text-xs leading-5 text-ink-500">{tool.description}</p>
              </Link>
            );
          })}
        </div>
      ) : (
        <p className="mt-4 text-sm text-ink-400">还没有收藏工具。<Link href="/tools" className="text-brand-600">去工具导航 →</Link></p>
      )}

      <h2 className="mt-10 text-lg font-bold text-ink-900">赞过的 AI 产品</h2>
      {(votedProducts ?? []).length > 0 ? (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {votedProducts!.map((item) => {
            const product = Array.isArray(item.product) ? item.product[0] : item.product;
            if (!product || product.status !== "approved" || product.deleted_at) return null;
            return (
              <Link key={item.product_id} href={`/products/${product.slug}`} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand-200">
                <h3 className="text-sm font-bold text-ink-900 transition group-hover:text-brand-700">{product.name}</h3>
                <p className="mt-2 line-clamp-2 text-xs leading-5 text-ink-500">{product.description}</p>
              </Link>
            );
          })}
        </div>
      ) : (
        <p className="mt-4 text-sm text-ink-400">还没有赞过产品。<Link href="/products" className="text-brand-600">去产品列表 →</Link></p>
      )}
    </DashboardShell>
  );
}
