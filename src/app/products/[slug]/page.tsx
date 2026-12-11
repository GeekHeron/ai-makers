import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailView } from "@/components/products/product-detail-view";
import { getCurrentSession } from "@/lib/auth/session";
import { demoProductComments, toDemoProduct } from "@/lib/data/demo-catalog";
import { getProductBySlug, listProductComments, listProductUpdates, supportsProductV2 } from "@/lib/data/products";
import { getSupabaseAdminClient, getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { products as seedProducts } from "@/lib/data/seed";
import type { ProductComment, ProductDetail, ProductUpdate } from "@/types";
import { breadcrumbJsonLd, pageMetadata, productJsonLd } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";

export function generateStaticParams() {
  return seedProducts.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  let product: ProductDetail | null = null;
  if (isSupabaseConfigured()) {
    const supabase = await getSupabaseServerClient();
    if (supabase) product = await getProductBySlug(supabase, slug).catch(() => null);
  }
  if (!product) {
    const index = seedProducts.findIndex((item) => item.slug === slug);
    const seed = index >= 0 ? seedProducts[index] : undefined;
    if (!seed) return { title: "AI 产品详情" };
    product = toDemoProduct(seed, index);
  }
  return pageMetadata({
    title: `${product.name} - AI 产品发布详情`,
    description: `${product.description.slice(0, 140)}。在 GEEKFORGE 了解 ${product.name} 的功能、使用场景与开发者信息。`,
    path: `/products/${slug}`,
    keywords: [product.name, product.category, "AI 产品发布", "独立开发者", "AI 创业项目"],
  });
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const configured = isSupabaseConfigured();
  const session = configured ? await getCurrentSession() : null;

  let product: ProductDetail | null = null;
  let comments: ProductComment[] = [];
  let updates: ProductUpdate[] = [];
  let v2 = false;

  if (configured) {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      try {
        v2 = await supportsProductV2(supabase);
        product = await getProductBySlug(supabase, slug, session?.user.id ?? null);
        if (product) {
          comments = await listProductComments(supabase, product.id);
          updates = await listProductUpdates(supabase, product.id);
        }
      } catch (error) {
        console.error("[product detail] failed", error);
      }
    }
  }

  if (!product) {
    const index = seedProducts.findIndex((item) => item.slug === slug);
    const seed = index >= 0 ? seedProducts[index] : undefined;
    if (!seed) notFound();
    product = toDemoProduct(seed, index);
    comments = demoProductComments.filter((comment) => comment.product_id === product?.id);
  } else if (configured) {
    // 页面直读数据库，不走 /api/v1/products/[slug]，因此在这里可信地累加浏览数。
    const admin = getSupabaseAdminClient();
    if (admin) {
      await admin.from("products").update({ view_count: product.view_count + 1 }).eq("id", product.id);
      product = { ...product, view_count: product.view_count + 1 };
    }
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: productJsonLd({ name: product.name, description: product.description, logo_url: product.logo_url, website_url: product.website_url, path: `/products/${slug}` }) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd([{ name: "AI 产品发布", path: "/products" }, { name: product.name, path: `/products/${slug}` }]) }} />
      <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ name: "AI 产品发布", href: "/products" }, { name: product.name }]} />
      </div>
      <ProductDetailView
        product={product}
      comments={comments}
      updates={updates}
      v2={v2}
      configured={configured}
      isLoggedIn={Boolean(session)}
        isOwner={Boolean(session && product.owner_id === session.user.id)}
      />
    </>
  );
}
