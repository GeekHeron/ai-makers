import type { Metadata } from "next";
import Link from "next/link";
import { getSiteLegalInfo } from "@/lib/legal/site-info";

export const metadata: Metadata = { title: "退款与争议处理规则", description: "GEEKFORGE 平台订单退款条件、申请流程、争议处理与投诉渠道。" };

export default function RefundPolicyPage() {
  const legal = getSiteLegalInfo();
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Refund & Dispute Policy</p>
      <h1 className="mt-2 text-3xl font-bold text-ink-900">退款与争议处理规则</h1>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-ink-500">
        <span>版本号：{legal.termsVersion}</span>
        <span>生效日期：{legal.effectiveDate}</span>
      </div>

      <div className="mt-8 space-y-7 rounded-2xl border border-slate-200 bg-white p-7 text-sm leading-7 text-ink-700 shadow-card sm:p-9">
        <section>
          <h2 className="text-lg font-bold text-ink-900">一、适用范围</h2>
          <p>本规则适用于通过本平台支付通道完成的商业市场服务订单。未通过平台支付的私下交易，平台无法核验交易记录，原则上不提供退款与争议协助。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">二、可申请退款的情形</h2>
          <ul className="ml-5 list-disc space-y-1">
            <li>服务方明确无法交付，或交付内容与约定严重不符；</li>
            <li>因平台或支付通道故障导致重复扣款，经核验属实；</li>
            <li>服务方发布虚假信息、存在欺诈，或违反平台规则被下架；</li>
            <li>双方协商一致同意退款，或其他依法应当退款的情形。</li>
          </ul>
          <p className="mt-2">因购买方单方面改变主意、未按约定提供必要配合，或已实际获得完整服务成果后提出的退款，平台可不予支持。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">三、申请流程与时限</h2>
          <p>购买方可在订单详情中发起退款申请，或通过 {legal.contactEmail} 提交，说明订单编号、退款理由并附必要凭证。平台在收到申请后 <strong>3 个工作日内</strong>受理，结合订单记录、交付凭证与双方陈述作出处理；情形复杂的，可延长并告知理由。</p>
          <p className="mt-2">退款审核通过后，款项按原支付渠道退回，到账时间以支付机构与银行处理为准，通常为 1–15 个工作日。已产生且不可撤销的第三方成本，可能在退款中据实扣除并向你说明。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">四、争议处理</h2>
          <p>双方对服务是否符合约定存在分歧的，应先友好协商；协商不成可提交平台，由平台依据交易记录、沟通凭证与 <Link className="text-brand-600 hover:underline" href="/market-terms">《商业市场服务协议》</Link> 作出处理意见。平台处理意见不构成司法裁决，任何一方仍可依法向消费者协会、市场监管部门投诉或向人民法院提起诉讼。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">五、投诉渠道</h2>
          <p>如对退款处理结果有异议，或发现平台内违规交易行为，可通过 {legal.contactEmail}{legal.complaintPhone ? `、投诉电话 ${legal.complaintPhone}` : ""} 提交。我们承诺书前告知的处理流程，及时受理、处理并反馈结果。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">六、说明</h2>
          <p>当前版本退款由平台管理员审核执行，购买方自助申请入口正在完善；在此期间请通过上述邮箱提交申请。本规则不排除你依法享有的法定权利。</p>
        </section>
      </div>
    </div>
  );
}
