import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { isSupabaseConfigured, getSupabaseServerClient } from "@/lib/supabase/server";
import { profileUpdateSchema } from "@/lib/validations/user";
import { getUserStats } from "@/lib/data/user-stats";

export const dynamic = "force-dynamic";

function unauthenticated() {
  if (!isSupabaseConfigured()) {
    return apiError("SERVICE_NOT_CONFIGURED", "尚未配置 Supabase 环境变量，账户功能暂不可用", 503);
  }
  return apiError(ERROR_CODES.UNAUTHORIZED, "请先登录", 401);
}

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return unauthenticated();

  const supabase = await getSupabaseServerClient();
  if (!supabase || !session.profile) return apiError(ERROR_CODES.NOT_FOUND, "用户资料不存在", 404);

  const stats = await getUserStats(supabase, session.user.id);

  return apiSuccess(
    {
      id: session.user.id,
      email: session.user.email ?? null,
      profile: session.profile,
      stats,
    },
    "获取成功",
  );
}

export async function PATCH(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return unauthenticated();

  const limit = rateLimit(`user-update:${clientIdentifier(request)}`, 30, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `操作过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return apiError(ERROR_CODES.VALIDATION_ERROR, "请求体必须为 JSON", 400);
  }

  const parsed = profileUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
  }

  const fields: Record<string, unknown> = Object.fromEntries(Object.entries(parsed.data).filter(([, value]) => value !== undefined));
  if (Object.keys(fields).length === 0) {
    return apiError(ERROR_CODES.VALIDATION_ERROR, "没有需要更新的字段", 400);
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return unauthenticated();

  const select = "id, username, display_name, avatar_url, bio, role, is_verified, is_banned, created_at, updated_at";
  let result = await supabase.from("profiles").update(fields).eq("id", session.user.id).select(select).single();
  // 0010 未迁移时 skills 列不存在：去掉该列重试，保证其它资料仍可保存。
  if (result.error && fields.skills !== undefined && /does not exist|42703|PGRST204/i.test(`${result.error.code} ${result.error.message}`)) {
    const rest = { ...fields };
    delete rest.skills;
    result = await supabase.from("profiles").update(rest).eq("id", session.user.id).select(select).single();
  }
  const { data, error } = result;

  if (error) {
    if (error.code === "23505") return apiError("USERNAME_TAKEN", "该用户名已被使用", 409);
    return apiError("UPDATE_FAILED", error.message, 400);
  }

  return apiSuccess(data, "资料已更新");
}
