import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FileText } from "lucide-react";
import { ListingEditor } from "@/components/market/listing-editor";
import { ConfigRequired } from "@/components/community/config-required";
import { getCurrentSession } from "@/lib/auth/session";
import { demoServiceCategories } from "@/lib/data/demo-market";
import { listServiceCategories } from "@/lib/data/market";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "发布 AI 服务" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function CreateMarketPage({ searchParams }: Props) {
  const rawParams = await searchParams;
  // 通过 ?type=request 切换为发布需求；默认发布服务。
  const typeValue = Array.isArray(rawParams.type) ? rawParams.type[0] : rawParams.type;
  if (typeValue === "request") redirect("/requests/create");

  const configured = isSupabaseConfigured();
  if (!configured) return <ConfigRequired title="发布 AI 服务" description="发布服务需要数据库写入。当前尚未配置 Supabase，请配置环境变量并执行 Migration 后重试。" />;

  const session = await getCurrentSession();
  if (!session) redirect("/login?next=/market/create");

  const supabase = await getSupabaseServerClient();
  let categories = demoServiceCategories;
  if (supabase) {
    try {
      const dbCategories = await listServiceCategories(supabase);
      if (dbCategories.length > 0) categories = dbCategories;
    } catch {
      // 使用默认分类兜底
    }
  }

  return (
    <>
      <ListingEditor kind="service" categories={categories} />
      <div className="mx-auto -mt-6 max-w-4xl px-4 pb-16 text-center sm:px-6 lg:px-8">
        <p className="text-xs text-ink-400">
          想发布商业需求？<Link href="/requests/create" className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-700"><FileText className="h-3.5 w-3.5" /> 前往需求大厅</Link>
        </p>
      </div>
    </>
  );
}
