import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BriefcaseBusiness } from "lucide-react";
import { ListingEditor } from "@/components/market/listing-editor";
import { ConfigRequired } from "@/components/community/config-required";
import { getCurrentSession } from "@/lib/auth/session";
import { demoRequestCategories } from "@/lib/data/demo-market";
import { listRequestCategories } from "@/lib/data/market";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "发布商业需求" };

export default async function CreateRequestPage() {
  const configured = isSupabaseConfigured();
  if (!configured) return <ConfigRequired title="发布商业需求" description="发布需求需要数据库写入。当前尚未配置 Supabase，请配置环境变量并执行 Migration 后重试。" />;

  const session = await getCurrentSession();
  if (!session) redirect("/login?next=/requests/create");

  const supabase = await getSupabaseServerClient();
  let categories = demoRequestCategories;
  if (supabase) {
    try {
      const dbCategories = await listRequestCategories(supabase);
      if (dbCategories.length > 0) categories = dbCategories;
    } catch {
      // 使用默认分类兜底
    }
  }

  return (
    <>
      <ListingEditor kind="request" categories={categories} />
      <div className="mx-auto -mt-6 max-w-4xl px-4 pb-16 text-center sm:px-6 lg:px-8">
        <p className="text-xs text-ink-400">
          想发布 AI 服务？<Link href="/market/create" className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-700"><BriefcaseBusiness className="h-3.5 w-3.5" /> 前往发布服务</Link>
        </p>
      </div>
    </>
  );
}
