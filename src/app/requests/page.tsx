import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { MarketExplorer } from "@/components/market/market-explorer";
import { getCurrentSession } from "@/lib/auth/session";
import {
  demoRequestCategories,
  demoServiceCategories,
  filterDemoRequests,
  filterDemoServices,
} from "@/lib/data/demo-market";
import {
  listRequestCategories,
  listRequests,
  listServiceCategories,
  listServices,
} from "@/lib/data/market";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { marketQuerySchema } from "@/lib/validations/market";
import type { MarketRequestDetail, Paginated, ServiceDetail } from "@/types";

export const metadata: Metadata = pageMetadata({
  title: "AI 商业需求大厅 - 发布与承接真实需求",
  description: "企业和个人发布的真实 AI 需求，支持服务商申请与受控联系。",
  path: "/requests",
  keywords: ["AI 商业需求", "AI 开发合作", "需求大厅"],
});


type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function RequestsPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const normalized: Record<string, string> = {};
  Object.entries(raw).forEach(([key, value]) => {
    const item = Array.isArray(value) ? value[0] : value;
    if (item) normalized[key] = item;
  });
  const parsed = marketQuerySchema.safeParse(normalized);
  const filters = { ...(parsed.success ? parsed.data : {}), view: "request" as const };

  const configured = isSupabaseConfigured();
  const session = configured ? await getCurrentSession() : null;
  const viewerId = session?.user.id ?? null;

  let services: Paginated<ServiceDetail> = filterDemoServices({});
  let requests: Paginated<MarketRequestDetail> = filterDemoRequests(filters);
  let serviceCategories = demoServiceCategories;
  let requestCategories = demoRequestCategories;

  if (configured) {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      try {
        services = await listServices(supabase, { viewerId, pageSize: 1 });
        requests = await listRequests(supabase, { ...filters, viewerId });
        const [svcCats, reqCats] = await Promise.all([
          listServiceCategories(supabase),
          listRequestCategories(supabase),
        ]);
        if (svcCats.length > 0) serviceCategories = svcCats;
        if (reqCats.length > 0) requestCategories = reqCats;
      } catch (error) {
        console.error("[requests] list failed", error);
      }
    }
  }

  return (
    <MarketExplorer
      view="request"
      services={services}
      requests={requests}
      serviceCategories={serviceCategories}
      requestCategories={requestCategories}
      filters={filters}
      configured={configured}
      isLoggedIn={Boolean(session)}
      basePath="/market"
    />
  );
}
