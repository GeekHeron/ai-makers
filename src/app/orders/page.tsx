import type { Metadata } from "next";
import Link from "next/link";
import { getSiteLegalInfo } from "@/lib/legal/site-info";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "订单与交易规则",
  description: "GEEKFORGE 订单成立、支付、平台服务费、退款、交付验收、结算与发票规则。",
  path: "/orders",
});

const cell = "border border-slate-200 px-3 py-2 align-top";

export default function OrdersPage() {
  const legal = getSiteLegalInfo();

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Order & Transaction Rules</p>
      <h1 className="mt-2 text-3xl font-bold text-ink-900">订单与交易规则</h1>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-ink-500">
        <span>版本号：{legal.termsVersion}</span>
        <span>生效日期：{legal.effectiveDate}</span>
      </div>

      <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-800">
        <strong>当前状态：</strong>在线支付渠道尚未配置，平台暂不支持实际在线支付。以下规则为支付功能启用后适用的规则；费率与流程以订单页面及 <Link className="font-semibold underline" href="/pricing">《费率说明》</Link> 为准。
      </div>

      <div className="mt-8 space-y-7 rounded-2xl border border-slate-200 bg-white p-7 text-sm leading-7 text-ink-700 shadow-card sm:p-9">
        <section>
          <h2 className="text-lg font-bold text-ink-900">一、适用范围与平台角色</h2>
          <p>本规则适用于通过本平台在线下单的服务订单。平台提供信息展示、订单记录、支付通道对接、技术服务费计算、退款申请处理与人工结算协助；除平台明确承诺外，平台不当然成为买卖双方服务合同的交易相对方，不代替服务商履行交付义务。</p>
          <p className="mt-2">用户之间的合作、服务或交易关系由双方自行建立并明确权利义务。平台不对服务质量、交付结果及合作收益作无条件保证，但依法应承担的责任除外。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">二、核心交易规则</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs leading-6">
              <tbody>
                <tr><td className={cell}><strong>订单成立</strong></td><td className={cell}>买家提交订单并生成支付信息时订单创建，状态为「待支付」；平台收到支付渠道成功通知并核验后，订单状态更新为「已支付」并生效。</td></tr>
                <tr><td className={cell}><strong>支付渠道</strong></td><td className={cell}>以订单页面展示的渠道为准，当前设计支持微信支付、支付宝等第三方支付机构。支付成功以支付渠道返回并由平台核验的成功通知为准，不以买家截图或口头说明为准。</td></tr>
                <tr><td className={cell}><strong>资金路径</strong></td><td className={cell}>在线支付启用时，买家款项通过第三方支付机构进入平台配置的商户账户；平台记录订单金额、技术服务费与服务商应收金额。平台不存储银行卡号与支付密码。</td></tr>
                <tr><td className={cell}><strong>平台服务费</strong></td><td className={cell}>以订单金额为计算基数，当前默认 5%（即 500 BPS），具体以平台公示及环境变量配置为准。服务费对应平台提供的信息展示、订单管理、支付通道对接、通知与争议协助等技术服务，不与支付通道手续费混同。</td></tr>
                <tr><td className={cell}><strong>服务交付</strong></td><td className={cell}>服务商应按订单约定或双方确认的内容、周期与标准交付，并保存必要交付凭证。平台不代替服务商交付。</td></tr>
                <tr><td className={cell}><strong>验收</strong></td><td className={cell}>买家应在合理期限内验收；有异议应及时提出并说明依据。双方对是否符合约定存在分歧的，按《退款与争议处理规则》处理。</td></tr>
                <tr><td className={cell}><strong>退款</strong></td><td className={cell}>买家可通过平台公布渠道提交退款申请，说明订单编号、理由并附凭证。平台管理员审核后通过原支付渠道发起退款；到账时间以支付机构与银行处理为准。具体条件见 <Link className="text-brand-600 hover:underline" href="/refund-policy">《退款与争议处理规则》</Link>。</td></tr>
                <tr><td className={cell}><strong>结算</strong></td><td className={cell}>当前版本不自动分账。服务商应收金额为订单金额扣除平台服务费及依法应扣款项后的余额，由平台依据订单状态人工结算。结算周期与所需账户信息以平台通知为准。</td></tr>
                <tr><td className={cell}><strong>发票</strong></td><td className={cell}>当前仅记录发票申请信息，尚未接入电子发票开具。开票主体、范围与方式将在能力上线后公示；本规则不承诺当前可开具发票。</td></tr>
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">三、禁止行为</h2>
          <ul className="ml-5 mt-2 list-disc space-y-1">
            <li>发布虚假服务、刷单、虚假交易或以欺诈为目的诱导付款；</li>
            <li>引导买家绕开平台私下交易，以规避服务费、退款与争议处理机制；</li>
            <li>恶意退款、重复申请退款或提供虚假凭证；</li>
            <li>利用订单或结算流程侵犯他人权益、洗钱、套现或从事其他违法活动。</li>
          </ul>
          <p className="mt-2">对存在上述行为的账号，平台有权采取下架内容、限制交易、冻结结算、暂停或终止服务等措施，并保存记录、依法向主管部门报告。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">四、争议处理</h2>
          <p>发生交易争议时，双方应先友好协商；协商不成的，可依 <Link className="text-brand-600 hover:underline" href="/refund-policy">《退款与争议处理规则》</Link> 提交平台协助。平台依据订单记录、交付凭证与双方陈述作出处理意见，该意见不构成司法裁决。任何一方仍可依法向消费者协会、市场监管部门投诉或向人民法院提起诉讼。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">五、其他</h2>
          <p>本规则为 <Link className="text-brand-600 hover:underline" href="/terms">《服务条款》</Link> 的专项规则，与 <Link className="text-brand-600 hover:underline" href="/market-terms">《商业市场服务协议》</Link> 共同适用。联系方式：{legal.contactEmail}{legal.complaintPhone ? `，投诉电话 ${legal.complaintPhone}` : ""}。</p>
        </section>
      </div>
    </div>
  );
}
