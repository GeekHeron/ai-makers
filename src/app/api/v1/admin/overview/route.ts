import { requireAdmin } from "@/lib/api/admin-guard";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { getAdminOverview } from "@/lib/data/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const { ctx, error } = await requireAdmin();
  if (error) return error;

  try {
    const overview = await getAdminOverview(ctx!.admin);
    return apiSuccess({ overview }, "获取成功");
  } catch (err) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, err instanceof Error ? err.message : "查询失败", 500);
  }
}
