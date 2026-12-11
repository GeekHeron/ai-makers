import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarketDetailView } from "@/components/market/market-detail-view";
import { getCurrentSession, isPrivileged } from "@/lib/auth/session";
import { demoRequests, demoServices } from "@/lib/data/demo-market";
import { getRequestById, getServiceById } from "@/lib/data/market";
import { getMyRequestApplication, listRequestApplications, supportsMatchingV2 } from "@/lib/data/matching";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { isPaymentConfigured } from "@/lib/payments";

type Props = { params: Promise<{ id: string }> };

async function resolve(id: string, viewerId?: string | null) {
  const demoService = demoServices.find((item) => item.id === id);
  if (demoService) return { kind: "service" as const, item: demoService };
  const demoRequest = demoRequests.find((item) => item.id === id);
  if (demoRequest) return { kind: "request" as const, item: demoRequest };

  if (!isSupabaseConfigured() || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await getSupabaseServerClient();
  if (!supabase) return null;
  try {
    const service = await getServiceById(supabase, id, viewerId);
    if (service) return { kind: "service" as const, item: service };
    const request = await getRequestById(supabase, id, viewerId);
    if (request) return { kind: "request" as const, item: request };
  } catch (error) {
    console.error("[market] detail failed", error);
  }
  return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const found = await resolve(id);
  if (!found) return { title: "商业详情" };
  return {
    title: found.item.title,
    description: found.item.description.slice(0, 160),
    alternates: { canonical: `/market/${id}` },
    openGraph: { title: found.item.title, description: found.item.description.slice(0, 160), url: `/market/${id}` },
  };
}

export default async function MarketDetailPage({ params }: Props) {
  const { id } = await params;
  const configured = isSupabaseConfigured();
  const session = configured ? await getCurrentSession() : null;
  const found = await resolve(id, session?.user.id ?? null);
  if (!found) notFound();

  // 示例数据无 is_owner；真实数据按 owner_id 判定。
  let isOwner = found.item.is_owner;
  if (configured && session) {
    const ownerId = found.kind === "service"
      ? (found.item as import("@/types").ServiceDetail).provider_id
      : (found.item as import("@/types").MarketRequestDetail).user_id;
    isOwner = ownerId === session.user.id || isPrivileged(session.profile);
  }

  let matchingV2 = false;
  let applications: import("@/types").RequestApplication[] = [];
  let appliedByMe = false;

  if (configured && found.kind === "request" && session) {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      try {
        matchingV2 = await supportsMatchingV2(supabase);
        if (matchingV2) {
          if (isOwner) applications = await listRequestApplications(supabase, found.item.id, session.user.id);
          else appliedByMe = Boolean(await getMyRequestApplication(supabase, found.item.id, session.user.id));
        }
      } catch (error) {
        console.error("[market] matching failed", error);
      }
    }
  }

  return (
    <MarketDetailView
      kind={found.kind}
      item={{ ...found.item, is_owner: isOwner }}
      applications={applications}
      appliedByMe={appliedByMe}
      matchingV2={matchingV2}
      configured={configured}
      isLoggedIn={Boolean(session)}
      viewerId={session?.user.id ?? null}
      paymentConfigured={isPaymentConfigured()}
    />
  );
}
