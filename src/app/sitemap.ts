import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { listPosts } from "@/lib/data/posts";
import { listTools } from "@/lib/data/tools";
import { listProducts } from "@/lib/data/products";
import { listProjects } from "@/lib/data/projects";
import { listServices, listRequests } from "@/lib/data/market";
import { getSiteUrl } from "@/lib/site-url";

const siteUrl = getSiteUrl().replace(/\/$/, "");

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPaths = [
    "", "/community", "/tools", "/products", "/projects", "/market", "/requests",
    "/pricing", "/creators", "/about", "/terms", "/privacy", "/ai-terms",
    "/ai-service-rules", "/community-rules", "/orders",
    "/market-terms", "/refund-policy", "/ip-policy",
  ];
  const staticRoutes: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" ? "daily" as const : "weekly" as const,
    priority: path === "" ? 1 : ["/tools", "/products", "/projects", "/market"].includes(path) ? 0.9 : 0.7,
  }));

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return staticRoutes;
  const supabase = createClient(url, key, { auth: { persistSession: false } });

  try {
    const [posts, tools, products, projects, services, requests] = await Promise.all([
      listPosts(supabase, { pageSize: 200 }),
      listTools(supabase, { pageSize: 200 }),
      listProducts(supabase, { pageSize: 200 }),
      listProjects(supabase, { pageSize: 200 }),
      listServices(supabase, { pageSize: 200 }),
      listRequests(supabase, { pageSize: 200 }),
    ]);

    const dynamicRoutes: MetadataRoute.Sitemap = [
      ...posts.items.map((item) => ({ path: `/community/${item.id}`, modified: item.updated_at })),
      ...tools.items.map((item) => ({ path: `/tools/${item.slug}`, modified: item.updated_at })),
      ...products.items.map((item) => ({ path: `/products/${item.slug}`, modified: item.updated_at })),
      ...projects.items.map((item) => ({ path: `/projects/${item.id}`, modified: item.updated_at })),
      ...services.items.map((item) => ({ path: `/market/${item.id}`, modified: item.updated_at })),
      ...requests.items.map((item) => ({ path: `/market/${item.id}`, modified: item.updated_at })),
    ]
      .filter((item, index, all) => all.findIndex((other) => other.path === item.path) === index)
      .map((item) => ({
        url: `${siteUrl}${item.path}`,
        lastModified: new Date(item.modified),
        changeFrequency: "monthly" as const,
        priority: 0.6,
      }));

    return [...staticRoutes, ...dynamicRoutes];
  } catch {
    return staticRoutes;
  }
}
