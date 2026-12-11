import { alipayProvider, isAlipayConfigured } from "@/lib/payments";
import { settleNotification } from "@/lib/payments/settlement";

export const dynamic = "force-dynamic";

/** 支付宝异步通知：RSA2 验签 → 映射统一事件 → 幂等落库。失败返回非 2xx 以便支付宝重试。 */
export async function POST(request: Request) {
  if (!isAlipayConfigured()) return new Response("FAIL", { status: 503 });

  try {
    const rawBody = await request.text();
    const headers: Record<string, string> = {};
    request.headers.forEach((value, key) => {
      headers[key.toLowerCase()] = value;
    });

    const result = await alipayProvider.parseNotify(headers, rawBody);
    const settled = await settleNotification("alipay", result);
    if (!settled.ok) {
      console.error("[alipay] settle failed", settled.error);
      return new Response("FAIL", { status: 500 });
    }
    // 支付宝约定：收到 success 七字即认为通知成功，其他会重试。
    return new Response("success", { status: 200 });
  } catch (error) {
    console.error("[alipay] notify invalid", error);
    return new Response("FAIL", { status: 400 });
  }
}
