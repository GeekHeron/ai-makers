import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { createReportSchema } from "@/lib/validations/report";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";

/**
 * 用户提交违规举报。
 * reports 表 RLS 允许本人 INSERT、仅管理员可改处理结果；服务端只做限流与审计，
 * 不替用户伪造举报内容。
 */
export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const userLimit = rateLimit(`report:${session.user.id}`, 10, 60_000);
  if (!userLimit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `提交过于频繁，请 ${userLimit.retryAfter} 秒后重试`, 429);
  }
  const ipLimit = rateLimit(`report-ip:${clientIdentifier(request)}`, 30, 60_000);
  if (!ipLimit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `请求过于频繁，请 ${ipLimit.retryAfter} 秒后重试`, 429);
  }

  try {
    const payload = await readJson(request);
    const parsed = createReportSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const supabase = await getSupabaseServerClient();
    if (!supabase) return serviceUnavailableError();

    const { target_type, target_id, reason, detail } = parsed.data;
    const reporterId = session.user.id;

    // 同一用户对同一对象同一原因在 24 小时内不重复受理，避免刷屏。
    const since = new Date(Date.now() - 24 * 3600_000).toISOString();
    const { data: existing } = await supabase
      .from("reports")
      .select("id")
      .eq("reporter_id", reporterId)
      .eq("target_type", target_type)
      .eq("target_id", target_id)
      .eq("reason", reason)
      .gte("created_at", since)
      .limit(1);
    if (existing && existing.length > 0) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, "你已提交过相同举报，我们正在处理，请耐心等待", 400);
    }

    const { data: report, error } = await supabase
      .from("reports")
      .insert({
        reporter_id: reporterId,
        target_type,
        target_id,
        reason,
        detail: detail ?? null,
      })
      .select("id, status, created_at")
      .single();
    if (error) throw new Error(error.message);

    // 审计仅记录元数据，不写入举报正文中的潜在敏感信息。
    await writeAuditLog({
      actorId: reporterId,
      action: "report.create",
      targetType: target_type,
      targetId: target_id,
      detail: { reason, reportId: report.id },
    });

    return apiSuccess(
      { id: report.id, status: report.status },
      "举报已提交，平台将在 3 个工作日内处理并通过站内通知反馈结果",
      201,
    );
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "提交失败", 500);
  }
}
