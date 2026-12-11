import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ListingEditor } from "@/components/market/listing-editor";
import { ConfigRequired } from "@/components/community/config-required";
import { getCurrentSession, isPrivileged } from "@/lib/auth/session";
import { demoRequestCategories, demoServiceCategories } from "@/lib/data/demo-market";
import {
  getRequestById,
  getServiceById,
  listRequestCategories,
  listServiceCategories,
} from "@/lib/data/market";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { MarketRequestDetail, ServiceDetail } from "@/types";

export const metadata: Metadata = { title: "编辑市场内容" };

type Props = { params: Promise<{ id: string }> };

export default async function EditMarketPage({ params }: Props) {
  const configured = isSupabaseConfigured();
  if (!configured) return <ConfigRequired title="编辑市场内容" />;

  const session = await getCurrentSession();
  if (!session) {
    const { id } = await params;
    redirect(`/login?next=${encodeURIComponent(`/market/${id}/edit`)}`);
  }

  const { id } = await params;
  const supabase = await getSupabaseServerClient();
  if (!supabase) return <ConfigRequired title="编辑市场内容" />;

  let kind: "service" | "request" = "service";
  let item: ServiceDetail | MarketRequestDetail | null = null;
  try {
    const service = await getServiceById(supabase, id, session.user.id);
    if (service) {
      kind = "service";
      item = service;
    } else {
      const request = await getRequestById(supabase, id, session.user.id);
      if (request) {
        kind = "request";
        item = request;
      }
    }
  } catch {
    // 未找到
  }
  if (!item) notFound();

  const ownerId = kind === "service" ? (item as ServiceDetail).provider_id : (item as MarketRequestDetail).user_id;
  if (ownerId !== session.user.id && !isPrivileged(session.profile)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-ink-900">无权编辑</h1>
        <p className="mt-3 text-sm text-ink-500">只有发布者可以编辑该内容。</p>
      </div>
    );
  }

  let categories = kind === "service" ? demoServiceCategories : demoRequestCategories;
  try {
    const dbCategories = kind === "service"
      ? await listServiceCategories(supabase)
      : await listRequestCategories(supabase);
    if (dbCategories.length > 0) categories = dbCategories;
  } catch {
    // 使用默认分类兜底
  }

  return <ListingEditor kind={kind} initial={item} categories={categories} />;
}
