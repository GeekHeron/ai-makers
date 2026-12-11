import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api/admin-guard";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { adminQuerySchema, contentKindSchema } from "@/lib/validations/admin";
import { listContentForReview, CONTENT_KINDS } from "@/lib/data/admin";
import type { ContentKind } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { ctx, error } = await requireAdmin();
  if (error) return error;

  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = adminQuerySchema.safeParse(params);
  if (!parsed.success) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
  }

  const kindResult = contentKindSchema.safeParse(params.kind);
  if (!kindResult.success) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, "缺少有效的内容类型 kind", 400);
  }

  try {
    const result = await listContentForReview(ctx!.admin, kindResult.data as ContentKind, parsed.data);
    return apiSuccess({ ...result, kinds: CONTENT_KINDS }, "获取成功");
  } catch (err) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, err instanceof Error ? err.message : "查询失败", 500);
  }
}
