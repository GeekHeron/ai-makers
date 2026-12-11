import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight, BadgeCheck, FileText, Package, Sparkles } from "lucide-react";
import { getUserContributions } from "@/lib/data/contributions";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { Profile } from "@/types";

export const metadata: Metadata = pageMetadata({
  title: "优秀创作者与优质内容 - GEEKFORGE",
  description: "查看平台认证创客的真实贡献记录与平台精选内容，不使用积分或排行榜分值。",
  path: "/creators",
  keywords: ["独立开发者", "优秀创作者", "AI 创业社区"],
});


function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
      <h2 className="text-base font-bold text-ink-900">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default async function CreatorsPage() {
  const configured = isSupabaseConfigured();
  if (!configured) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-ink-500">
        配置 Supabase 后展示真实创作者与优质内容，不提供模拟榜单。
      </div>
    );
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-ink-500">暂时无法连接数据库。</div>;
  }

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_url, bio, role, is_verified, is_banned, created_at, updated_at")
    .eq("is_banned", false)
    .or("is_verified.eq.true,role.eq.moderator,role.eq.admin")
    .limit(12);

  const creators = await Promise.all(
    ((profiles ?? []) as Profile[]).map(async (profile) => ({
      profile,
      contributions: await getUserContributions(supabase, profile),
    })),
  );

  const [{ data: posts }, { data: products }] = await Promise.all([
    supabase.from("posts").select("id, title, excerpt, like_count, comment_count").eq("is_featured", true).eq("status", "approved").is("deleted_at", null).order("created_at", { ascending: false }).limit(5),
    supabase.from("products").select("slug, name, description, vote_count").eq("is_featured", true).eq("status", "approved").is("deleted_at", null).order("created_at", { ascending: false }).limit(5),
  ]);

  let tools: { slug: string; name: string; description: string; rating: number; review_count: number }[] = [];
  try {
    const result = await supabase
      .from("ai_tools")
      .select("slug, name, description, rating, review_count")
      .eq("editor_pick", true)
      .eq("status", "approved")
      .order("rating", { ascending: false })
      .limit(5);
    tools = (result.data ?? []) as typeof tools;
  } catch {
    // 0007 未迁移时忽略编辑精选。
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Community</p>
      <h1 className="mt-2 text-3xl font-bold text-ink-900">优秀创作者与优质内容</h1>
      <p className="mt-2 text-sm leading-6 text-ink-500">
        这里展示的是平台认证身份与真实已审核内容，不使用积分、经验值或可刷的排行榜分值。数据来自公开记录，仅作浏览参考。
      </p>

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        {creators.length > 0 ? creators.map(({ profile, contributions }) => (
          <Link key={profile.id} href={`/u/${profile.username}`} className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:border-brand-200 hover:shadow-lift">
            <UserAvatar src={profile.avatar_url} name={profile.display_name} className="h-11 w-11" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-sm font-bold text-ink-900 group-hover:text-brand-700">{profile.display_name}</p>
                {profile.is_verified ? <BadgeCheck className="h-4 w-4 shrink-0 text-brand-600" /> : null}
              </div>
              <p className="mt-0.5 truncate text-xs text-ink-400">@{profile.username} · {contributions.stage}</p>
              <p className="mt-2 line-clamp-2 text-xs leading-5 text-ink-500">{profile.bio || "这位创客还没有填写简介。"}</p>
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ink-400">
                <span>公开帖子 {contributions.posts}</span>
                <span>产品 {contributions.products}</span>
                <span>项目 {contributions.projects}</span>
                <span>精选 {contributions.featured}</span>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-ink-400" />
          </Link>
        )) : (
          <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-ink-400 lg:col-span-2">暂无认证创作者。</p>
        )}
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <Panel title="平台精选帖子">
          {(posts ?? []).length > 0 ? (
            <ul className="space-y-3">
              {posts?.map((post) => (
                <li key={post.id}>
                  <Link href={`/community/${post.id}`} className="group block rounded-xl border border-slate-100 p-3 transition hover:border-brand-200">
                    <p className="line-clamp-2 text-sm font-medium text-ink-800 group-hover:text-brand-700">{post.title}</p>
                    <p className="mt-1 text-[11px] text-ink-400">{post.like_count} 赞 · {post.comment_count} 评论</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="text-xs text-ink-400">暂无精选帖子。</p>}
        </Panel>
        <Panel title="精选产品">
          {(products ?? []).length > 0 ? (
            <ul className="space-y-3">
              {products?.map((product) => (
                <li key={product.slug}>
                  <Link href={`/products/${product.slug}`} className="group block rounded-xl border border-slate-100 p-3 transition hover:border-brand-200">
                    <p className="truncate text-sm font-medium text-ink-800 group-hover:text-brand-700">{product.name}</p>
                    <p className="mt-1 text-[11px] text-ink-400">{product.vote_count} 赞</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="text-xs text-ink-400">暂无精选产品。</p>}
        </Panel>
        <Panel title="编辑精选工具">
          {(tools ?? []).length > 0 ? (
            <ul className="space-y-3">
              {tools?.map((tool) => (
                <li key={tool.slug}>
                  <Link href={`/tools/${tool.slug}`} className="group block rounded-xl border border-slate-100 p-3 transition hover:border-brand-200">
                    <p className="truncate text-sm font-medium text-ink-800 group-hover:text-brand-700">{tool.name}</p>
                    <p className="mt-1 text-[11px] text-ink-400">{tool.review_count > 0 ? `${tool.rating.toFixed(1)} 分` : "暂无评分"}</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="text-xs text-ink-400">暂无编辑精选（需执行 0007 迁移并标记）。</p>}
        </Panel>
      </div>

      <div className="mt-6 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-ink-500">
        <Sparkles className="h-4 w-4 text-brand-600" />
        <span>认证身份由平台审核，内容标记来自已审核记录；本页不展示、也不计算任何积分。</span>
        <Link href="/community" className="ml-auto inline-flex items-center gap-1 font-semibold text-brand-600"><FileText className="h-3.5 w-3.5" /> 逛社区</Link>
        <Link href="/products" className="inline-flex items-center gap-1 font-semibold text-brand-600"><Package className="h-3.5 w-3.5" /> 看产品</Link>
      </div>
    </div>
  );
}
