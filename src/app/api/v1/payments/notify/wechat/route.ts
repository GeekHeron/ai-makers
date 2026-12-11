import { isWeChatConfigured, wechatProvider } from "@/lib/payments";
import { settleNotification } from "@/lib/payments/settlement";

export const dynamic = "force-dynamic";

/** 微信支付 V3 回调：验签 → 解密 → 幂等落库。失败必须返回非 2xx 以便渠道重试。 */
export async function POST(request: Request) {
  if (!isWeChatConfigured()) return new Response("FAIL", { status: 503 });

  try {
    const rawBody = await request.text();
    const headers: Record<string, string> = {};
    request.headers.forEach((value, key) => {
      headers[key.toLowerCase()] = value;
    });

    const result = await wechatProvider.parseNotify(headers, rawBody);
    const settled = await settleNotification("wechat", result);
    if (!settled.ok) {
      console.error("[wechat-pay] settle failed", settled.error);
      return new Response("FAIL", { status: 500 });
    }
    return new Response("success", { status: 200 });
  } catch (error) {
    console.error("[wechat-pay] notify invalid", error);
    return new Response("FAIL", { status: 400 });
  }
}
