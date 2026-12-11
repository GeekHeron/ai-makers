import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseAdminClient, getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { getUserContact, saveUserContact, supportsMatchingV2 } from "@/lib/data/matching";
import { z } from "zod";

export const dynamic = "force-dynamic";

const optionalText = z.string().trim().max(120).nullable().optional();
const contactSchema = z.object({ email: optionalText, phone: optionalText, wechat: optionalText });

export async function GET() {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();
  const admin = getSupabaseAdminClient();
  if (!admin) return serviceUnavailableError();
  return apiSuccess({ contact: await getUserContact(admin, session.user.id) }, "获取成功");
}

export async function PUT(request: Request) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();
  const supabase = await getSupabaseServerClient();
  if (!supabase || !(await supportsMatchingV2(supabase))) {
    return apiError("MIGRATION_REQUIRED", "请先执行 0009 迁移以保存联系方式", 503);
  }
  try {
    const parsed = contactSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }
    const admin = getSupabaseAdminClient();
    if (!admin) return serviceUnavailableError();
    await saveUserContact(admin, session.user.id, {
      email: parsed.data.email ?? null,
      phone: parsed.data.phone ?? null,
      wechat: parsed.data.wechat ?? null,
    });
    return apiSuccess({ contact: parsed.data }, "联系方式已保存，仅匹配通过后对方可见");
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "保存失败", 500);
  }
}
