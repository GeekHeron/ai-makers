import type { NextResponse } from "next/server";
import { getCurrentSession, isSuperAdmin, type SessionContext } from "@/lib/auth/session";
import { apiError, ERROR_CODES } from "@/lib/api/response";
import { serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface AdminContext {
  session: SessionContext;
  admin: SupabaseClient;
}

type GuardFailure = NextResponse;

/**
 * 统一后台鉴权：未配置 503、未登录 401、非管理员 403、无 service_role 503。
 * needSuper=true 时仅超级管理员（admin）可访问。
 */
export async function requireAdmin(needSuper = false): Promise<{ ctx: AdminContext; error?: undefined } | { ctx?: undefined; error: GuardFailure }> {
  if (!isSupabaseConfigured()) return { error: serviceUnavailableError() };

  const session = await getCurrentSession();
  if (!session) return { error: unauthenticatedError() };

  const isModerator = session.profile?.role === "moderator" || session.profile?.role === "admin";
  if (!isModerator) {
    return { error: apiError(ERROR_CODES.FORBIDDEN, "需要管理员权限", 403) };
  }
  if (needSuper && !isSuperAdmin(session.profile)) {
    return { error: apiError(ERROR_CODES.FORBIDDEN, "该操作仅超级管理员可执行", 403) };
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return { error: apiError("SERVICE_NOT_CONFIGURED", "尚未配置 SUPABASE_SERVICE_ROLE_KEY，管理功能暂不可用", 503) };
  }

  return { ctx: { session, admin } };
}
