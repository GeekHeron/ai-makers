import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BadgeCheck, Bookmark, CalendarDays, FileText, FolderKanban, Package, Share2, Sparkles, UserRound } from "lucide-react";
import { FollowButton } from "@/components/users/follow-button";
import { getCurrentSession } from "@/lib/auth/session";
import { getUserContributions } from "@/lib/data/contributions";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { Profile } from "@/types";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params;
  return { title: `@${username} 的个人主页`, description: `查看 GEEKFORGE 创客 @${username} 的公开资料、作品与真实贡献记录。` };
}

function NotConfigured() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center">
      <div className="rounded-2xl border border-brand-100 bg-white p-8 shadow-card">
        <UserRound className="mx-auto h-10 w-10 text-brand-600" />
        <h1 className="mt-4 text-2xl font-bold text-ink-900">用户主页待配置</h1>
        <p className="mt-3 text-sm leading-7 text-ink-500">配置 Supabase 后，这里会展示真实创客的公开资料与发布内容。当前不提供模拟数据。</p>
        <Link href="/register" className="mt-6 inline-flex rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">成为创客</Link>
      </div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-ink-400">{text}</p>;
}

export default async function UserProfilePage({ params }: { params: Promise<{ username: string }> }) {
  if (!isSupabaseConfigured()) return <NotConfigured />;
  const { username } = await params;
  const supabase = await getSupabaseServerClient();
  if (!supabase) return <NotConfigured />;

  const { data } = await supabase.from("profiles").select("*").eq("username", username).maybeSingle();
  if (!data) notFound();
  const profile = data as Profile;

  const session = await getCurrentSession();
  const isSelf = session?.user.id === profile.id;

  const [{ count: postCount }, { count: followerCount }, { count: followingCount }] = await Promise.all([
    supabase.from("posts").select("id", { count: "exact", head: true }).eq("author_id", profile.id).eq("status", "approved").is("deleted_at", null),
    supabase.from("user_follows").select("follower_id", { count: "exact", head: true }).eq("following_id", profile.id),
    supabase.from("user_follows").select("following_id", { count: "exact", head: true }).eq("follower_id", profile.id),
  ]);

  let isFollowing = false;
  if (session && !isSelf) {
    const { data: follow } = await supabase.from("user_follows").select("follower_id").eq("follower_id", session.user.id).eq("following_id", profile.id).maybeSingle();
    isFollowing = Boolean(follow);
  }

  const [{ data: posts }, { data: products }, { data: projects }] = await Promise.all([
    supabase.from("posts").select("id, title, excerpt, category, created_at").eq("author_id", profile.id).eq("status", "approved").is("deleted_at", null).order("created_at", { ascending: false }).limit(5),
    supabase.from("products").select("slug, name, description, category, cover_url, vote_count").eq("owner_id", profile.id).eq("status", "approved").is("deleted_at", null).order("created_at", { ascending: false }).limit(4),
    supabase.from("projects").select("id, title, description, stage").eq("owner_id", profile.id).eq("status", "approved").is("deleted_at", null).order("created_at", { ascending: false }).limit(4),
  ]);

  const contributions = await getUserContributions(supabase, profile);
  let recentFavorites: { id: string; title: string; href: string }[] = [];
  if (isSelf) {
    const { data: marks } = await supabase
      .from("bookmarks")
      .select("target_type, target_id")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(10);
    const postIds = (marks ?? []).filter((item) => item.target_type === "post").map((item) => item.target_id);
    const { data: markedPosts } = postIds.length > 0
      ? await supabase.from("posts").select("id, title").in("id", postIds)
      : { data: [] };
    recentFavorites = [
      ...(markedPosts ?? []).map((post) => ({ id: post.id, title: post.title, href: `/community/${post.id}` })),
      ...(marks ?? []).filter((item) => item.target_type !== "post").map((item) => ({
        id: item.target_id,
        title: item.target_type === "tool" ? "收藏的 AI 工具" : item.target_type === "product" ? "收藏的产品" : "收藏的商业服务",
        href: "/dashboard/favorites",
      })),
    ].slice(0, 6);
  }

  const roleLabel = { member: "普通创客", verified: "认证创客", moderator: "内容管理员", admin: "超级管理员" }[profile.role];
  const skills = profile.skills ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="relative h-28 bg-gradient-to-r from-brand-600 via-blue-600 to-indigo-700">
          <div className="absolute right-4 top-4">
            <Link href={`/u/${profile.username}`} className="inline-flex items-center gap-1.5 rounded-lg bg-white/20 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/30">
              <Share2 className="h-3.5 w-3.5" /> 分享主页
            </Link>
          </div>
        </div>
        <div className="px-6 pb-6 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <div className="-mt-12 flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-gradient-to-br from-brand-500 to-indigo-600 text-3xl font-bold text-white shadow-card">
                {profile.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img loading="lazy" decoding="async" src={profile.avatar_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  profile.display_name.slice(0, 1).toUpperCase()
                )}
              </div>
              <div className="pb-1">
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold text-ink-900">{profile.display_name}</h1>
                  {profile.is_verified ? <BadgeCheck className="h-5 w-5 text-brand-600" /> : null}
                </div>
                <p className="mt-0.5 text-sm text-ink-400">@{profile.username} · {roleLabel}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 pb-1">
              {isSelf ? (
                <Link href="/dashboard/profile" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700">编辑资料</Link>
              ) : (
                <FollowButton targetId={profile.id} username={profile.username} initialFollowing={isFollowing} initialFollowers={followerCount ?? 0} isLoggedIn={Boolean(session)} />
              )}
            </div>
          </div>

          <p className="mt-5 text-sm leading-7 text-ink-700">{profile.bio || "这位创客还没有填写简介。"}</p>
          {skills.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {skills.map((skill) => <span key={skill} className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">#{skill}</span>)}
            </div>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-x-7 gap-y-2 text-sm">
            <span className="text-ink-500"><strong className="mr-1 text-ink-900">{postCount ?? 0}</strong> 篇帖子</span>
            <Link href={`/u/${profile.username}/followers`} className="text-ink-500 transition hover:text-brand-700"><strong className="mr-1 text-ink-900">{followerCount ?? 0}</strong> 位关注者</Link>
            <Link href={`/u/${profile.username}/following`} className="text-ink-500 transition hover:text-brand-700"><strong className="mr-1 text-ink-900">{followingCount ?? 0}</strong> 个关注</Link>
            <span className="inline-flex items-center gap-1.5 text-ink-400"><CalendarDays className="h-4 w-4" /> {new Date(profile.created_at).toLocaleDateString("zh-CN")} 加入</span>
          </div>
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-ink-900"><Sparkles className="h-5 w-5 text-brand-600" /> 创客成长与信誉</h2>
            <p className="mt-1 text-xs text-ink-400">{contributions.stageBasis}</p>
          </div>
          <span className="rounded-full bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand-700">{contributions.stage}</span>
        </div>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {contributions.records.map((record) => (
            <div key={record} className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-ink-600">{record}</div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink-500">
          <span>身份：{profile.is_verified ? "平台认证" : "未认证"}</span>
          <span>账号角色：{roleLabel}</span>
          <span>平台精选内容：{contributions.featured} 条</span>
          <Link href="/creators" className="font-semibold text-brand-600 hover:underline">查看优秀创作者 →</Link>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="flex items-center gap-2"><FileText className="h-5 w-5 text-brand-600" /><h2 className="text-base font-bold text-ink-900">发布记录 · 帖子</h2></div>
          {posts?.length ? (
            <ul className="mt-4 space-y-3">
              {posts.map((post) => (
                <li key={post.id}>
                  <Link href={`/community/${post.id}`} className="group block rounded-xl border border-slate-100 p-3 transition hover:border-brand-200 hover:bg-brand-50/40">
                    <span className="text-[11px] text-brand-600">{post.category}</span>
                    <p className="mt-1 text-sm font-semibold text-ink-800 transition group-hover:text-brand-700">{post.title}</p>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-ink-500">{post.excerpt}</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty text="暂无公开帖子" />}
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <div className="flex items-center gap-2"><Package className="h-5 w-5 text-brand-600" /><h2 className="text-base font-bold text-ink-900">作品展示 · 产品</h2></div>
            {products?.length ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {products.map((product) => (
                  <Link key={product.slug} href={`/products/${product.slug}`} className="group overflow-hidden rounded-xl border border-slate-100 transition hover:border-brand-200">
                    <div className="flex h-20 items-center justify-center bg-gradient-to-br from-brand-500 to-indigo-600 text-2xl font-bold text-white/90">
                      {product.cover_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img loading="lazy" decoding="async" src={product.cover_url} alt="" className="h-full w-full object-cover" />
                      ) : product.name.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="p-3">
                      <p className="truncate text-sm font-semibold text-ink-800 group-hover:text-brand-700">{product.name}</p>
                      <p className="mt-0.5 truncate text-[11px] text-ink-400">{product.category} · {product.vote_count} 赞</p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : <Empty text="暂无公开产品" />}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <div className="flex items-center gap-2"><FolderKanban className="h-5 w-5 text-brand-600" /><h2 className="text-base font-bold text-ink-900">参与的项目</h2></div>
            {projects?.length ? (
              <ul className="mt-4 space-y-2">
                {projects.map((project) => (
                  <li key={project.id}>
                    <Link href={`/projects/${project.id}`} className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 text-sm text-ink-700 transition hover:bg-brand-50">
                      <span className="truncate">{project.title}</span><ArrowRight className="h-4 w-4 shrink-0 text-ink-400" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <Empty text="暂无公开项目" />}
          </section>

          {isSelf ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
              <div className="flex items-center gap-2"><Bookmark className="h-5 w-5 text-brand-600" /><h2 className="text-base font-bold text-ink-900">我的收藏记录</h2></div>
              <p className="mt-1 text-xs text-ink-400">仅你可见，其他访客不会看到收藏内容。</p>
              {recentFavorites.length > 0 ? (
                <ul className="mt-3 space-y-1.5">
                  {recentFavorites.map((item) => (
                    <li key={`${item.href}-${item.id}`}>
                      <Link href={item.href} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm text-ink-700 transition hover:bg-brand-50">
                        <span className="truncate">{item.title}</span><ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : <Empty text="还没有收藏" />}
              <Link href="/dashboard/favorites" className="mt-3 inline-flex text-xs font-semibold text-brand-600 hover:underline">查看全部收藏 →</Link>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
