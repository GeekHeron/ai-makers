import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { CheckoutPanel } from "@/components/payments/checkout-panel";
import { getCurrentSession } from "@/lib/auth/session";
import { getServiceById } from "@/lib/data/market";
import { isMockAllowed, isPaymentConfigured } from "@/lib/payments";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "扫码结算", description: "GEEKFORGE 服务订单结算。" , robots: { index: false, follow: false } };

export default async function CheckoutPage({ params }: Props) {
  const { id } = await params;
  if (!isSupabaseConfigured() || !/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const session = await getCurrentSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(`/checkout/${id}`)}`);

  const supabase = await getSupabaseServerClient();
  if (!supabase) notFound();
  const service = await getServiceById(supabase, id, session.user.id);
  if (!service || service.status !== "approved") notFound();

  const paymentConfigured = isPaymentConfigured();
  const canPay = Boolean(service.price_cents && paymentConfigured && !service.is_owner);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <Link href={`/market/${id}`} className="inline-flex items-center gap-1.5 text-sm text-ink-500 transition hover:text-brand-600">
        <ArrowLeft className="h-4 w-4" /> 返回服务详情
      </Link>
      <h1 className="mt-6 text-3xl font-bold text-ink-900">扫码结算</h1>
      <p className="mt-2 text-sm text-ink-500">订单由平台记录，支付由支付渠道处理。</p>

      {!canPay ? (
        <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm leading-7 text-amber-800">
          <p className="font-semibold">当前服务暂不支持在线支付</p>
          <p className="mt-2">
            {service.is_owner
              ? "这是你发布的服务，无需为自己下单。"
              : !service.price_cents
                ? "发布方尚未设置在线支付价格，请返回详情页联系发布方。"
                : "支付渠道尚未配置，请稍后再试。"}
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <CheckoutPanel
            serviceId={service.id}
            title={service.title}
            amountCents={service.price_cents as number}
            mockPossible={isMockAllowed()}
          />
          <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <h2 className="text-base font-bold text-ink-900">交易说明</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-ink-600">
              <li>· 平台按订单金额收取服务费，具体费率见 <Link href="/pricing" className="text-brand-600 hover:underline">费率说明</Link>。</li>
              <li>· 支付成功后订单自动生效，双方可在个人中心查看。</li>
              <li>· 退款需由平台管理员审核处理；发票目前仅记录申请信息。</li>
              <li>· 服务交付与验收由买卖双方自行约定，平台不代替履约。</li>
            </ul>
            <p className="mt-6 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-ink-500">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              支付密钥仅保存在服务端，页面不会接触商户私钥或 APIv3 密钥。
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
