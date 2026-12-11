import { getSupabaseAdminClient } from "@/lib/supabase/server";
import { listContentForReview } from "@/lib/data/admin";
import type { AdminContentItem, ContentKind, Paginated } from "@/types";

/** 为审核页加载数据；未配置 service_role 或查询失败时返回空页。 */
export async function loadContentPage(
  kind: ContentKind,
  status: string,
  page: number,
): Promise<Paginated<AdminContentItem>> {
  const admin = getSupabaseAdminClient();
  if (!admin) return { items: [], total: 0, page, pageSize: 15, totalPages: 0 };
  try {
    return await listContentForReview(admin, kind, { status, page, pageSize: 15 });
  } catch (error) {
    console.error(`[admin] load ${kind} failed`, error);
    return { items: [], total: 0, page, pageSize: 15, totalPages: 0 };
  }
}

export function parseAdminParams(raw: Record<string, string | string[] | undefined>): { status: string; page: number } {
  const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] : value;
  const status = first(raw.status) ?? "pending";
  const pageValue = Number(first(raw.page) ?? "1");
  return { status: ["pending", "approved", "rejected", "suspended"].includes(status) ? status : "pending", page: Number.isFinite(pageValue) && pageValue >= 1 ? pageValue : 1 };
}
