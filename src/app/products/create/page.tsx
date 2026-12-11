import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProductEditor } from "@/components/products/product-editor";
import { ConfigRequired } from "@/components/community/config-required";
import { getCurrentSession } from "@/lib/auth/session";
import { demoProductCategories } from "@/lib/data/demo-catalog";
import { listProductCategories } from "@/lib/data/products";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "发布 AI 产品" };

export default async function CreateProductPage() {
  const configured = isSupabaseConfigured();
  if (!configured) {
    return <ConfigRequired title="发布 AI 产品" description="发布产品需要数据库写入。当前尚未配置 Supabase，请复制 .env.example 为 .env.local 填入配置，并执行 0001 与 0002 Migration 后重试。" />;
  }

  const session = await getCurrentSession();
  if (!session) redirect("/login?next=/products/create");

  const supabase = await getSupabaseServerClient();
  let categories = demoProductCategories;
  if (supabase) {
    try {
      const dbCategories = await listProductCategories(supabase);
      if (dbCategories.length > 0) categories = dbCategories;
    } catch {
      // 使用默认分类兜底
    }
  }

  return <ProductEditor categories={categories} />;
}
