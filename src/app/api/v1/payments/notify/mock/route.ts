import type { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { isMockAllowed, mockProvider } from "@/lib/payments";
import { settleNotification } from "@/lib/payments/settlement";

export const dynamic = "force-dynamic";

/** 仅供本地联调：生产环境必须显式开启 PAYMENT_ALLOW_MOCK 才可用。 */
export async function POST(request: NextRequest) {
  if (!isMockAllowed()) return apiError("FORBIDDEN", "Mock 支付未开放", 403);

  try {
    const rawBody = await request.text();
    const result = await mockProvider.parseNotify({}, rawBody);
    const settled = await settleNotification("mock", result);
    if (!settled.ok) return apiError("SETTLE_FAILED", settled.error ?? "落库失败", 500);
    return apiSuccess({ orderNo: result.orderNo, duplicate: Boolean(settled.duplicate) }, "已确认支付");
  } catch (error) {
    return apiError("VALIDATION_ERROR", error instanceof Error ? error.message : "回调数据无效", 400);
  }
}
