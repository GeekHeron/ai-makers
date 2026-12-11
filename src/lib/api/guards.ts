import { apiError, ERROR_CODES } from "@/lib/api/response";
import { isSupabaseConfigured } from "@/lib/supabase/server";

/** 未登录统一响应：未配置环境与未登录状态明确区分。 */
export function unauthenticatedError() {
  if (!isSupabaseConfigured()) {
    return apiError("SERVICE_NOT_CONFIGURED", "尚未配置 Supabase 环境变量，该功能暂不可用", 503);
  }
  return apiError(ERROR_CODES.UNAUTHORIZED, "请先登录", 401);
}

export function serviceUnavailableError() {
  return apiError("SERVICE_NOT_CONFIGURED", "尚未配置 Supabase 环境变量，该功能暂不可用", 503);
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new Error("请求体必须为 JSON");
  }
}
