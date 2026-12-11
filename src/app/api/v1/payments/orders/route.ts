import type { NextRequest } from "next/server";
import QRCode from "qrcode";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, apiSuccess, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { createPaymentOrderSchema } from "@/lib/validations/payment";
import { splitAmount, getNotifyPath, getPaymentProvider, getPaymentProviderName, isPaymentConfigured, wechatConfig, alipayConfig } from "@/lib/payments";
import { writeAuditLog } from "@/lib/data/audit";
import { getSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";
const UUID_RE = /^[0-9a-f-]{36}$/i;

function makeOrderNo(): string {
  const time = new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
  return `GF${time}${Math.random().toString(16).slice(2, 10).toUpperCase()}`;
}

/** 当前用户作为买家或卖家的订单列表。 */
export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const admin = getSupabaseAdminClient();
  if (!admin) return apiError("SERVICE_NOT_CONFIGURED", "服务端密钥未配置", 503);

  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  const role = params.role === "seller" ? "seller" : "buyer";
  const column = role === "seller" ? "seller_id" : "buyer_id";

  const { data, error } = await admin
    .from("payment_orders")
    .select("*")
    .eq(column, session.user.id)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return apiError(ERROR_CODES.INTERNAL_ERROR, "订单查询失败", 500);

  return apiSuccess({ orders: data ?? [], role }, "获取成功");
}

/** 为已审核、设置了在线价格的服务创建支付订单。 */
export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  if (!isPaymentConfigured()) {
    return apiError("PAYMENT_NOT_CONFIGURED", "支付渠道尚未配置，暂不支持在线支付", 503);
  }

  const limit = rateLimit(`payment-order:${clientIdentifier(request)}`, 10, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `下单过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }

  try {
    const payload = await readJson(request);
    const parsed = createPaymentOrderSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }
    const { serviceId } = parsed.data;
    if (!UUID_RE.test(serviceId)) return apiError(ERROR_CODES.VALIDATION_ERROR, "服务 ID 无效", 400);

    const admin = getSupabaseAdminClient();
    if (!admin) return apiError("SERVICE_NOT_CONFIGURED", "服务端密钥未配置", 503);

    const { data: service, error: serviceError } = await admin
      .from("services")
      .select("id, provider_id, title, price_cents, status, deleted_at")
      .eq("id", serviceId)
      .maybeSingle();
    if (serviceError) return apiError(ERROR_CODES.INTERNAL_ERROR, "服务查询失败", 500);
    if (!service || service.status !== "approved" || service.deleted_at) {
      return apiError(ERROR_CODES.NOT_FOUND, "服务不存在或尚未通过审核", 404);
    }
    if (service.provider_id === session.user.id) {
      return apiError(ERROR_CODES.FORBIDDEN, "不能购买自己发布的服务", 403);
    }
    if (!service.price_cents || service.price_cents < 100) {
      return apiError("PRICE_NOT_SET", "该服务未设置在线支付价格，请联系发布方", 400);
    }

    const provider = getPaymentProvider();
    const orderNo = makeOrderNo();
    const configuredNotifyUrl = provider.name === "wechat"
      ? wechatConfig.notifyUrl
      : provider.name === "alipay" ? alipayConfig.notifyUrl : "";
    const notifyUrl = configuredNotifyUrl || `${getSiteUrl()}${getNotifyPath(provider.name)}`;
    const paymentIntent = await provider.createNativeOrder({
      orderNo,
      description: `GEEKFORGE 服务：${service.title}`.slice(0, 120),
      amountCents: service.price_cents,
      notifyUrl,
    });
    const { platformFeeCents, sellerAmountCents } = splitAmount(service.price_cents);

    const { data: order, error: insertError } = await admin
      .from("payment_orders")
      .insert({
        order_no: orderNo,
        buyer_id: session.user.id,
        seller_id: service.provider_id,
        service_id: service.id,
        title: service.title,
        amount_cents: service.price_cents,
        platform_fee_cents: platformFeeCents,
        seller_amount_cents: sellerAmountCents,
        status: "pending",
        provider: provider.name,
        provider_trade_no: paymentIntent.providerTradeNo ?? null,
        qr_code_url: paymentIntent.codeUrl,
      })
      .select("*")
      .single();
    if (insertError) {
      console.error("[payment] order insert failed", insertError.message);
      return apiError(ERROR_CODES.INTERNAL_ERROR, "订单创建失败", 500);
    }

    let qrDataUrl = "";
    try {
      qrDataUrl = await QRCode.toDataURL(paymentIntent.codeUrl, { width: 320, margin: 1 });
    } catch {
      // 二维码生成失败不影响下单，前端仍可展示支付链接。
    }

    await writeAuditLog({
      actorId: session.user.id,
      action: "payment.order.create",
      targetType: "payment_order",
      targetId: order.id,
      detail: { orderNo, amountCents: order.amount_cents, provider: provider.name },
    });

    return apiSuccess(
      { order, codeUrl: paymentIntent.codeUrl, qrDataUrl, provider: getPaymentProviderName() },
      "订单已创建，请扫码支付",
      201,
    );
  } catch (error) {
    console.error("[payment] create order failed", error);
    return apiError(ERROR_CODES.INTERNAL_ERROR, "下单失败，请稍后重试", 500);
  }
}
