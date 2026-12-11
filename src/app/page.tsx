import { Hero } from "@/components/home/hero";
import { ToolsSection } from "@/components/home/tools-section";
import { ProductsSection } from "@/components/home/products-section";
import { ProjectsSection } from "@/components/home/projects-section";
import { MarketSection } from "@/components/home/market-section";
import { CommunitySection } from "@/components/home/community-section";
import { JoinCTA } from "@/components/home/join-cta";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = pageMetadata({
  title: "GEEKFORGE · AI 工具大全与 AI 创业社区",
  description: "让每一个 AI 创意，都有机会成为一门生意。发现 AI 工具、发布 AI 产品、寻找创业伙伴、对接 AI 商业需求。",
  path: "/",
  keywords: ["AI 工具大全", "AI 创业社区", "AI 产品发布", "独立开发者", "AI 创业项目", "AI 商业需求", "AI 开发合作"],
});

export default function HomePage() {
  return (
    <>
      <Hero />
      <ToolsSection />
      <ProductsSection />
      <ProjectsSection />
      <MarketSection />
      <CommunitySection />
      <JoinCTA />
    </>
  );
}
