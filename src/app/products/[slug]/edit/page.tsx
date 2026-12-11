import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ProductEditor } from "@/components/products/product-editor";
import { ConfigRequired } from "@/components/community/config-required";
import { getCurrentSession } from "@/lib/auth/session";
import { demoProductCategories } from "@/lib/data/demo-catalog";
import { getProductBySlug, listProductCategories } from "@/lib/data/products";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "编辑 AI 产品" };

export default async function EditProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const configured = isSupabaseConfigured();
  if (!configured) {
    return <ConfigRequired title="编辑 AI 产品" description="编辑产品需要数据库写入，请先配置 Supabase。" />;
  }

  const { slug } = await params;
  const session = await getCurrentSession();
  if (!session) redirect(`/login?next=/products/${slug}/edit`);

  const supabase = await getSupabaseServerClient();
  if (!supabase) notFound();

  const product = await getProductBySlug(supabase, slug, session.user.id).catch(() => null);
  if (!product) notFound();
  if (product.owner_id !== session.user.id) notFound();

  let categories = demoProductCategories;
  try {
    const dbCategories = await listProductCategories(supabase);
    if (dbCategories.length > 0) categories = dbCategories;
  } catch {
    // 使用默认分类兜底
  }

  return <ProductEditor initial={product} categories={categories} />;
}
