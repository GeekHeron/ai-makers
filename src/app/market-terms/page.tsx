import type { Metadata } from "next";
import Link from "next/link";
import { getSiteLegalInfo } from "@/lib/legal/site-info";

export const metadata: Metadata = { title: "商业市场服务协议", description: "GEEKFORGE 商业市场的撮合规则、交易责任、支付结算与商户义务。" };

export default function MarketTermsPage() {
  const legal = getSiteLegalInfo();
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Marketplace Terms</p>
      <h1 className="mt-2 text-3xl font-bold text-ink-900">商业市场服务协议</h1>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-ink-500">
        <span>版本号：{legal.termsVersion}</span>
        <span>生效日期：{legal.effectiveDate}</span>
      </div>

      <div className="mt-8 space-y-7 rounded-2xl border border-slate-200 bg-white p-7 text-sm leading-7 text-ink-700 shadow-card sm:p-9">
        <p>本协议适用于你在 GEEKFORGE 商业市场发布服务、需求，或通过平台下单购买服务的行为。使用相关功能即表示你同意本协议；协议与 <Link className="text-brand-600 hover:underline" href="/terms">《服务条款》</Link> 共同适用。</p>

        <section>
          <h2 className="text-lg font-bold text-ink-900">一、平台角色与责任边界</h2>
          <p>本平台是网络交易平台提供者与信息撮合服务者，<strong>不是任何具体交易的一方</strong>。我们提供信息展示、订单记录、支付通道、通知与争议协助，但不参与服务的实际交付，也不对服务的质量、结果、安全性作保证。交易双方（发布方与购买方）应就服务内容、交付标准、周期与验收自行达成一致，并各自承担相应责任。</p>
          <p>平台依法履行交易信息记录与留存、经营者身份核验、违法信息处置、协助消费者维权等法定义务。因平台故意或重大过失造成你损失的，依法承担责任。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">二、发布方（服务商）义务</h2>
          <ul className="ml-5 list-disc space-y-1">
            <li>确保具备提供所发布服务所需的合法资质、能力与授权，信息真实、准确，不作虚假宣传；</li>
            <li>发布的服务须经平台审核通过后方可公开展示与设置在线支付价格；</li>
            <li>按约定交付服务，保存交付凭证，配合处理退款与争议；</li>
            <li>遵守 <Link className="text-brand-600 hover:underline" href="/ip-policy">《知识产权与商业广告政策》</Link>，不发布侵权或违法广告内容。</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">三、购买方义务</h2>
          <ul className="ml-5 list-disc space-y-1">
            <li>下单前充分了解服务内容、交付标准与卖家信息，理性判断交易风险；</li>
            <li>通过平台提供的支付通道付款，不私下转账；私下交易产生的纠纷平台难以协助；</li>
            <li>收到服务后及时验收，有异议在合理期限内提出，无正当理由拒不确认可能影响退款权利。</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">四、支付与结算</h2>
          <p>平台支持微信支付、支付宝等支付渠道（以实际配置为准），支付由持牌支付机构处理，平台不存储银行卡号与支付密码。订单支付成功后，平台按公示费率收取技术服务费（默认 5%，以 <Link className="text-brand-600 hover:underline" href="/pricing">费率说明</Link> 为准），卖家应收为订单金额扣除服务费后的余额。</p>
          <p className="mt-2">当前版本结算由平台人工处理，不提供自动分账；发票功能当前仅记录申请信息，尚未接入电子发票开具。平台会在相关能力上线后更新本协议。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">五、退款与争议</h2>
          <p>退款条件、流程与时限见 <Link className="text-brand-600 hover:underline" href="/refund-policy">《退款与争议处理规则》</Link>。发生争议时，双方应先友好协商；协商不成的，可提交平台客服，平台依据交易记录、沟通凭证与本协议作出处理意见。平台的处理不构成司法裁决，任何一方仍可依法向主管部门投诉或提起诉讼。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">六、违规处置</h2>
          <p>对发布虚假服务、刷单、欺诈、私下交易规避平台规则、恶意退款或其他违规行为的账号，平台有权采取下架内容、限制交易、冻结结算、暂停或终止账号等措施，并保存记录、依法向主管部门报告。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">七、联系渠道</h2>
          <p>商户入驻、交易投诉与咨询：{legal.contactEmail}{legal.complaintPhone ? `，投诉电话 ${legal.complaintPhone}` : ""}。我们将在收到请求后及时处理并反馈。</p>
        </section>
      </div>
    </div>
  );
}
