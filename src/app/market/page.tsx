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
  title: "AI 商业市场 - 商业需求与技术服务撮合",
  description: "发现真实 AI 商业需求与服务商，查看预算、技术方向与合作进度。",
  path: "/market",
  keywords: ["AI 商业需求", "AI 技术服务商", "商业撮合"],
});


type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function MarketPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const normalized: Record<string, string> = {};
  Object.entries(raw).forEach(([key, value]) => {
    const item = Array.isArray(value) ? value[0] : value;
    if (item) normalized[key] = item;
  });
  const parsed = marketQuerySchema.safeParse(normalized);
  const baseFilters = parsed.success ? parsed.data : {};
  const view: "service" | "request" = normalized.view === "request" ? "request" : "service";

  // 仅对当前视图应用搜索/分类/分页筛选，另一个视图取全量用于 tab 计数与切换。
  const filters = { ...baseFilters, view };

  const configured = isSupabaseConfigured();
  const session = configured ? await getCurrentSession() : null;
  const viewerId = session?.user.id ?? null;

  let services: Paginated<ServiceDetail> = filterDemoServices(view === "service" ? filters : {});
  let requests: Paginated<MarketRequestDetail> = filterDemoRequests(view === "request" ? filters : {});
  let serviceCategories = demoServiceCategories;
  let requestCategories = demoRequestCategories;

  if (configured) {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      try {
        services = await listServices(supabase, view === "service" ? { ...filters, viewerId } : { viewerId, pageSize: 1 });
        requests = await listRequests(supabase, view === "request" ? { ...filters, viewerId } : { viewerId, pageSize: 1 });
        const [svcCats, reqCats] = await Promise.all([
          listServiceCategories(supabase),
          listRequestCategories(supabase),
        ]);
        if (svcCats.length > 0) serviceCategories = svcCats;
        if (reqCats.length > 0) requestCategories = reqCats;
      } catch (error) {
        console.error("[market] list failed", error);
      }
    }
  }

  return (
    <MarketExplorer
      view={view}
      services={services}
      requests={requests}
      serviceCategories={serviceCategories}
      requestCategories={requestCategories}
      filters={filters}
      configured={configured}
      isLoggedIn={Boolean(session)}
    />
  );
}
