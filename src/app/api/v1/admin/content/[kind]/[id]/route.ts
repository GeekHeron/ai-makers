import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api/admin-guard";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { readJson } from "@/lib/api/guards";
import { contentKindSchema, reviewContentSchema } from "@/lib/validations/admin";
import { getContentOwner, updateContentStatus } from "@/lib/data/admin";
import { createNotification } from "@/lib/data/notifications";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { writeAuditLog } from "@/lib/data/audit";
import type { ContentKind } from "@/types";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ kind: string; id: string }> };
const UUID_RE = /^[0-9a-f-]{36}$/i;

const kindLabels: Record<ContentKind, string> = {
  post: "帖子", tool: "工具", product: "产品", project: "项目", service: "服务", request: "需求",
};
const statusLabels: Record<string, string> = {
  approved: "已通过", rejected: "未通过", suspended: "已下架",
};

/** 审核内容：通过 / 拒绝 / 下架，并通知作者。 */
export async function PATCH(request: NextRequest, context: Context) {
  const { ctx, error } = await requireAdmin();
  if (error) return error;

  const { kind: rawKind, id } = await context.params;
  const kindResult = contentKindSchema.safeParse(rawKind);
  if (!kindResult.success) return apiError(ERROR_CODES.VALIDATION_ERROR, "内容类型无效", 400);
  if (!UUID_RE.test(id)) return apiError(ERROR_CODES.VALIDATION_ERROR, "内容 ID 无效", 400);

  const limit = rateLimit(`admin-review:${clientIdentifier(request)}`, 60, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `操作过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  try {
    const payload = await readJson(request);
    const parsed = reviewContentSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    // 状态守卫触发器依赖 auth.uid() 识别管理员，必须用携带用户会话的客户端写入。
    const supabase = await getSupabaseServerClient();
    if (!supabase) return apiError("SERVICE_NOT_CONFIGURED", "无法建立用户会话客户端", 503);

    const kind = kindResult.data as ContentKind;
    const info = await getContentOwner(ctx!.admin, kind, id);
    if (!info) return apiError(ERROR_CODES.NOT_FOUND, "内容不存在", 404);

    await updateContentStatus(supabase, kind, id, parsed.data.status);

    // 通知作者审核结果（失败不影响主操作）。
    if (info.ownerId) {
      await createNotification({
        userId: info.ownerId,
        type: "review_result",
        title: `你的${kindLabels[kind]}审核结果`,
        content: `「${info.title.slice(0, 40)}」已${statusLabels[parsed.data.status] ?? parsed.data.status}${parsed.data.reason ? `：${parsed.data.reason}` : ""}`,
        link: info.status === "approved" ? kindHref(kind, id) : "/dashboard",
      });
    }

    await writeAuditLog({
      actorId: ctx!.session.user.id,
      action: "admin.content.review",
      targetType: kind,
      targetId: id,
      detail: { status: parsed.data.status, reason: parsed.data.reason ?? null, previousStatus: info.status },
    });

    return apiSuccess({ id, status: parsed.data.status }, `已${statusLabels[parsed.data.status] ?? "处理"}`);
  } catch (err) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, err instanceof Error ? err.message : "审核失败", 500);
  }
}

function kindHref(kind: ContentKind, id: string): string {
  if (kind === "post") return `/community/${id}`;
  if (kind === "service" || kind === "request") return `/market/${id}`;
  if (kind === "project") return `/projects/${id}`;
  return `/${kind === "tool" ? "tools" : "products"}/${id}`;
}
