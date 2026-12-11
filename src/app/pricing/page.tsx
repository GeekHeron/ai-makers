import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Info } from "lucide-react";

export const metadata: Metadata = {
  title: "费率说明",
  description: "GEEKFORGE 平台交易服务费、支付流程与退款规则说明。",
};

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Pricing</p>
      <h1 className="mt-2 text-3xl font-bold text-ink-900">费率说明</h1>
      <p className="mt-3 text-sm leading-7 text-ink-500">
        平台不对会员收费，仅在服务订单支付成功时按订单金额收取技术服务费。费率以环境变量 <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">PLATFORM_FEE_BPS</code> 配置，默认 5%。
      </p>
      <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-800">
        <strong>当前状态：</strong>支付渠道尚未配置，在线支付暂不可用。以下为功能启用后的规则；订单成立、退款、结算与发票细则见 <Link className="font-semibold underline" href="/orders">《订单与交易规则》</Link>。
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <h2 className="text-lg font-bold text-ink-900">买家</h2>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-ink-600">
            <li className="flex gap-2"><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />扫码支付订单金额，不额外支付手续费。</li>
            <li className="flex gap-2"><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />支付成功后订单自动生效，可在个人中心查看。</li>
            <li className="flex gap-2"><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />退款由平台管理员审核处理。</li>
          </ul>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <h2 className="text-lg font-bold text-ink-900">服务商</h2>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-ink-600">
            <li className="flex gap-2"><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />发布服务免费；设置在线支付价格后即可收款。</li>
            <li className="flex gap-2"><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />订单记录展示订单金额、平台服务费与预计入账。</li>
            <li className="flex gap-2"><Info className="mt-1 h-4 w-4 shrink-0 text-brand-600" />当前版本不自动分账，结算由平台人工处理。</li>
          </ul>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm leading-7 text-amber-800">
        <p className="font-semibold">边界说明</p>
        <p className="mt-2">
          平台提供信息展示、订单记录与支付通道，不代替买卖双方完成服务交付与验收；未设置在线支付价格的服务仍为线下撮合。发票目前仅记录申请信息，电子发票能力将在后续版本开放。
        </p>
      </div>

      <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-brand-600">
        <Link href="/orders" className="hover:underline">《订单与交易规则》</Link>
        <Link href="/market-terms" className="hover:underline">《商业市场服务协议》</Link>
        <Link href="/refund-policy" className="hover:underline">《退款与争议处理规则》</Link>
        <Link href="/ip-policy" className="hover:underline">《知识产权与商业广告政策》</Link>
      </div>
      <Link href="/market" className="mt-6 inline-flex rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">浏览商业市场</Link>
    </div>
  );
}
