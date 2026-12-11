import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Package, Pencil, Plus } from "lucide-react";
import { ConfigNotice } from "@/components/dashboard/config-notice";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getCurrentSession } from "@/lib/auth/session";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "我的产品" };
export const dynamic = "force-dynamic";

const statusLabel: Record<string, string> = {
  pending: "审核中",
  approved: "已发布",
  rejected: "未通过",
  suspended: "已下架",
};

export default async function MyProductsPage() {
  if (!isSupabaseConfigured()) return <ConfigNotice />;
  const session = await getCurrentSession();
  if (!session) redirect("/login?next=%2Fdashboard%2Fproducts");
  if (!session.profile) return <ConfigNotice />;

  const supabase = await getSupabaseServerClient();
  if (!supabase) return <ConfigNotice />;

  const { data: products } = await supabase
    .from("products")
    .select("id, slug, name, status, vote_count, comment_count, created_at")
    .eq("owner_id", session.user.id)
    .is("deleted_at", null)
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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-900">我的产品</h1>
          <p className="mt-1 text-sm text-ink-500">管理你发布的 AI 产品与审核状态，最多展示最近 50 个。</p>
        </div>
        <Link href="/products/create" className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
          <Plus className="h-4 w-4" /> 发布产品
        </Link>
      </div>

      {products && products.length > 0 ? (
        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
          {products.map((product) => (
            <div key={product.id} className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-5 py-4 last:border-0">
              <div className="min-w-0 flex-1">
                <Link href={`/products/${product.slug}`} className="block truncate text-sm font-semibold text-ink-800 transition hover:text-brand-700">{product.name}</Link>
                <p className="mt-1 truncate text-xs text-ink-400">{new Date(product.created_at).toLocaleDateString("zh-CN")} · {product.vote_count} 点赞 · {product.comment_count} 评论</p>
              </div>
              <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-ink-600">{statusLabel[product.status] ?? product.status}</span>
              <Link href={`/products/${product.slug}/edit`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-ink-600 transition hover:border-brand-300 hover:text-brand-700">
                <Pencil className="h-3.5 w-3.5" /> 编辑
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <Package className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-medium text-ink-700">还没有发布产品</p>
          <Link href="/products/create" className="mt-3 inline-block text-xs font-semibold text-brand-600">去发布第一个产品 →</Link>
        </div>
      )}
    </DashboardShell>
  );
}
