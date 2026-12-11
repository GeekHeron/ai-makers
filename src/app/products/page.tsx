import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { ProductExplorer } from "@/components/products/product-explorer";
import { getCurrentSession } from "@/lib/auth/session";
import { demoProductCategories, filterDemoProducts } from "@/lib/data/demo-catalog";
import { listProductCategories, listProducts } from "@/lib/data/products";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { productQuerySchema } from "@/lib/validations/product";
import type { Paginated, ProductDetail } from "@/types";

export const metadata: Metadata = pageMetadata({
  title: "AI 产品发布 - 独立开发者作品展示",
  description: "发现独立开发者发布的 AI 产品，查看核心功能、使用场景与真实用户反馈。",
  path: "/products",
  keywords: ["AI 产品发布", "独立开发者", "AI 创业项目"],
});


type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const normalized: Record<string, string> = {};
  Object.entries(raw).forEach(([key, value]) => {
    const item = Array.isArray(value) ? value[0] : value;
    if (item) normalized[key] = item;
  });
  const parsed = productQuerySchema.safeParse(normalized);
  const filters = parsed.success ? parsed.data : {};

  const configured = isSupabaseConfigured();
  const session = configured ? await getCurrentSession() : null;

  let initial: Paginated<ProductDetail> = filterDemoProducts(filters);
  let categories: string[] = demoProductCategories;

  if (configured) {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      try {
        initial = await listProducts(supabase, { ...filters, viewerId: session?.user.id ?? null });
        const dbCategories = await listProductCategories(supabase);
        if (dbCategories.length > 0) categories = dbCategories;
      } catch (error) {
        console.error("[products] list failed", error);
      }
    }
  }

  return (
    <ProductExplorer
      initial={initial}
      categories={categories}
      filters={filters}
      configured={configured}
      isLoggedIn={Boolean(session)}
    />
  );
}
