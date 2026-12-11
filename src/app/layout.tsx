import type { Metadata } from "next";
import "./globals.css";
import "katex/dist/katex.min.css";
import { AppShell } from "@/components/layout/app-shell";
import { ToastProvider } from "@/components/ui/toast-provider";
import { getSiteUrl } from "@/lib/site-url";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "GEEKFORGE · 苍鹭创客空间｜AI 工具大全与 AI 创业社区",
    template: "%s | GEEKFORGE · 苍鹭创客空间",
  },
  description: "让每一个 AI 创意，都有机会成为一门生意。发现 AI 工具、发布 AI 产品、寻找创业伙伴、对接 AI 商业需求。",
  keywords: ["AI 工具大全", "AI 创业社区", "AI 产品发布", "独立开发者", "AI 创业项目", "AI 商业需求", "AI 开发合作", "GEEKFORGE"],
  openGraph: {
    type: "website",
    locale: "zh_CN",
    siteName: "GEEKFORGE · 苍鹭创客空间",
    title: "GEEKFORGE · 苍鹭创客空间｜AI 工具大全与 AI 创业社区",
    description: "让每一个 AI 创意，都有机会成为一门生意。",
    url: siteUrl,
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "GEEKFORGE · 苍鹭创客空间" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "GEEKFORGE · 苍鹭创客空间",
    description: "让每一个 AI 创意，都有机会成为一门生意。",
    images: ["/og-image.png"],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: websiteJsonLd() }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: organizationJsonLd() }} />
        <ToastProvider>
          <AppShell>{children}</AppShell>
        </ToastProvider>
      </body>
    </html>
  );
}
