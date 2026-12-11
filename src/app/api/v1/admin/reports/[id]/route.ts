import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api/admin-guard";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { readJson } from "@/lib/api/guards";
import { reportDecisionSchema } from "@/lib/validations/admin";
import { decideReport } from "@/lib/data/admin";
import { writeAuditLog } from "@/lib/data/audit";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };
const UUID_RE = /^[0-9a-f-]{36}$/i;

export async function PATCH(request: NextRequest, context: Context) {
  const { ctx, error } = await requireAdmin();
  if (error) return error;

  const { id } = await context.params;
  if (!UUID_RE.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "举报 ID 无效", 400);

  const limit = rateLimit(`admin-report:${clientIdentifier(request)}`, 60, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `操作过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  try {
    const payload = await readJson(request);
    const parsed = reportDecisionSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const supabase = await getSupabaseServerClient();
    if (!supabase) return apiError("SERVICE_NOT_CONFIGURED", "无法建立用户会话客户端", 503);
    await decideReport(supabase, id, parsed.data.status, ctx!.session.user.id);

    await writeAuditLog({
      actorId: ctx!.session.user.id,
      action: "admin.report.decision",
      targetType: "report",
      targetId: id,
      detail: { status: parsed.data.status, note: parsed.data.note ?? null },
    });

    return apiSuccess({ id, status: parsed.data.status }, parsed.data.status === "resolved" ? "举报已标记处理" : "举报已驳回");
  } catch (err) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, err instanceof Error ? err.message : "处理失败", 500);
  }
}
