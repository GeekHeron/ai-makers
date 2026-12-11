import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchResults } from "@/components/search/search-results";

export const metadata: Metadata = {
  title: "全站搜索",
  description: "搜索 GEEKFORGE 上的社区帖子、AI 工具、产品、创业项目与商业机会。",
  robots: { index: false, follow: false },
};

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-5xl px-4 py-16 text-sm text-ink-500">正在加载搜索结果…</div>}>
      <SearchResults />
    </Suspense>
  );
}
