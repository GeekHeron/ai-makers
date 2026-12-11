import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/site-url";

export const SITE_NAME = "GEEKFORGE · 苍鹭创客空间";
export const SITE_TAGLINE = "让每一个 AI 创意，都有机会成为一门生意。";

export function absoluteUrl(path = "/"): string {
  return `${getSiteUrl().replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}

export function pageMetadata({
  title,
  description,
  path,
  keywords,
  image = "/og-image.png",
  index = true,
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  image?: string;
  index?: boolean;
}): Metadata {
  const url = absoluteUrl(path);
  return {
    title,
    description,
    keywords,
    alternates: { canonical: url },
    robots: index ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      type: "website",
      locale: "zh_CN",
      siteName: SITE_NAME,
      title,
      description,
      url,
      images: [{ url: absoluteUrl(image), width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [absoluteUrl(image)],
    },
  };
}

function jsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function websiteJsonLd() {
  return jsonLd({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: "GEEKFORGE",
    url: absoluteUrl("/"),
    description: "AI 工具大全、AI 创业社区、AI 产品发布、AI 创业项目与 AI 商业需求对接平台。",
    inLanguage: "zh-CN",
    potentialAction: {
      "@type": "SearchAction",
      target: `${absoluteUrl("/search")}?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  });
}

export function organizationJsonLd() {
  return jsonLd({
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: absoluteUrl("/"),
    logo: absoluteUrl("/logo.png"),
    description: SITE_TAGLINE,
  });
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return jsonLd({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  });
}

export function toolJsonLd(tool: {
  name: string;
  description: string;
  website_url: string;
  logo_url?: string | null;
  rating?: number;
  review_count?: number;
  path: string;
}) {
  return jsonLd({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: tool.name,
    description: tool.description,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: tool.website_url,
    image: tool.logo_url ? absoluteUrl(tool.logo_url) : undefined,
    aggregateRating: tool.review_count && tool.review_count > 0
      ? { "@type": "AggregateRating", ratingValue: tool.rating ?? 0, reviewCount: tool.review_count }
      : undefined,
    mainEntityOfPage: absoluteUrl(tool.path),
  });
}

export function productJsonLd(product: {
  name: string;
  description: string;
  logo_url?: string | null;
  website_url?: string | null;
  path: string;
}) {
  return jsonLd({
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.logo_url ? absoluteUrl(product.logo_url) : undefined,
    url: absoluteUrl(product.path),
    brand: { "@type": "Brand", name: "GEEKFORGE" },
    mainEntityOfPage: absoluteUrl(product.path),
  });
}

export function projectJsonLd(project: { title: string; description: string; path: string }) {
  return jsonLd({
    "@context": "https://schema.org",
    "@type": "Project",
    name: project.title,
    description: project.description,
    url: absoluteUrl(project.path),
    mainEntityOfPage: absoluteUrl(project.path),
  });
}
