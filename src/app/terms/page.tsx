import type { Metadata } from "next";
import Link from "next/link";
import { getSiteLegalInfo } from "@/lib/legal/site-info";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "服务条款",
  description: "GEEKFORGE 用户服务条款：账号规则、内容责任、商业服务与交易、责任限制、条款变更及争议解决。",
  path: "/terms",
});

const sectionClass = "rounded-2xl border border-slate-200 bg-white p-7 text-sm leading-7 text-ink-700 shadow-card sm:p-9";
const h2Class = "text-lg font-bold text-ink-900";
const h3Class = "mt-4 font-semibold text-ink-900";
const listClass = "ml-5 mt-2 list-disc space-y-1";

export default function TermsPage() {
  const legal = getSiteLegalInfo();
  const operator = legal.operatorName ?? "运营主体待配置";

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Terms of Service</p>
      <h1 className="mt-2 text-3xl font-bold text-ink-900">服务条款</h1>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-ink-500">
        <span>版本号：{legal.termsVersion}</span>
        <span>生效日期：{legal.effectiveDate}</span>
        <span>运营主体：{legal.operatorName ?? <span className="text-amber-700">待配置</span>}</span>
      </div>

      {legal.icpPending ? (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-800">
          <strong>备案公示：</strong>本站 ICP 备案正在办理中，取得备案号后将据实公示。我们不会展示任何虚构的备案信息。运营主体与统一社会信用代码已据实公示。
        </div>
      ) : null}

      <div className="mt-8 space-y-7">
        <section className={sectionClass}>
          <p>欢迎使用 GEEKFORGE（以下简称「本平台」）。本条款由{operator}（以下简称「我们」或「平台」）与你共同订立。你注册、登录或使用本平台，即表示已阅读、理解并同意本条款；如你代表某一组织使用本平台，你确认有权代表该组织接受本条款。</p>
          <p className="mt-3">本条款与 <Link className="text-brand-600 hover:underline" href="/privacy">《隐私政策》</Link> 共同构成你使用本平台的基础协议。针对具体业务，另有专项规则；专项规则与本条款不一致的，就特定业务以专项规则为准：</p>
          <ul className={listClass}>
            <li><Link className="text-brand-600 hover:underline" href="/community-rules">《社区内容管理规则》</Link>：发帖、侵权投诉、审核与申诉、账号处罚。</li>
            <li><Link className="text-brand-600 hover:underline" href="/orders">《订单与交易规则》</Link>：支付、服务费、退款、交付、验收、结算与发票。</li>
            <li><Link className="text-brand-600 hover:underline" href="/ai-terms">《AI 服务与数据处理协议》</Link> 与 <Link className="text-brand-600 hover:underline" href="/ai-service-rules">《AI 服务使用规则》</Link>。</li>
            <li><Link className="text-brand-600 hover:underline" href="/market-terms">《商业市场服务协议》</Link>、<Link className="text-brand-600 hover:underline" href="/refund-policy">《退款与争议处理规则》</Link>、<Link className="text-brand-600 hover:underline" href="/ip-policy">《知识产权与商业广告政策》</Link>。</li>
          </ul>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>一、服务内容与适用人群</h2>
          <p>本平台提供 AI 创业社区、AI 工具导航、AI 产品发布、创业项目合作、商业需求对接、服务订单管理、支付通道对接及 AI 智能助手等网络信息服务与交易技术服务。具体功能以平台实际上线的服务为准，我们可能根据法律法规与运营需要对功能进行调整。</p>
          <p className="mt-2">本服务面向年满 18 周岁、具有完全民事行为能力的自然人；不满 18 周岁的使用者须在监护人陪同与同意下使用。你应确保使用行为符合所在地法律法规。本平台不对任何行业许可、资质或专业性结论作出承诺。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>二、账号注册、使用与管理</h2>
          <h3 className={h3Class}>2.1 账号使用规则</h3>
          <p>你应使用真实、有效的信息注册账号，并妥善保管登录凭证。你不得：</p>
          <ul className={listClass}>
            <li>冒用他人身份或虚假身份注册、使用账号；</li>
            <li>批量注册、恶意注册，或通过技术手段绕过注册限制；</li>
            <li>买卖、出租、出借、转让账号或账号权益；</li>
            <li>利用平台进行垃圾营销、恶意引流、骚扰或诈骗；</li>
            <li>利用技术手段攻击平台、爬取数据、绕过权限控制或干扰服务运行。</li>
          </ul>
          <h3 className={h3Class}>2.2 账号安全责任</h3>
          <p>你应妥善保管账号及登录凭证，不得将账号提供给未经授权的第三方使用。<strong>因你保管不善、主动共享账号或其他可归责于你的原因导致账号被他人使用，你应依法承担相应责任</strong>；发现账号异常或未经授权使用时，应及时通知平台。若因平台自身安全漏洞或过错造成你的损失，平台依法承担相应责任。</p>
          <h3 className={h3Class}>2.3 违规处置措施</h3>
          <p>用户角色与权限由平台依据规则通过服务端分配与变更，普通用户不得自行修改。平台可根据违规性质、情节与影响，采取以下一种或多种措施：警告；内容隐藏、删除或下架；限制发布；暂停部分功能；暂时冻结账号；永久封禁账号。对存在紧急风险的情形，平台可先行采取必要限制措施，再根据核查结果决定是否恢复。</p>
          <h3 className={h3Class}>2.4 账号注销与协议终止</h3>
          <p>你可以按照平台公布的方式申请注销账号。平台在核实身份并处理必要事项后依法办理。注销账号不影响注销前已产生的合法交易义务、未解决争议及依法需要保存的信息。你违反本条款或法律法规且情节严重的，平台有权依法限制或终止相关服务，并在法律要求或合理必要的情况下通知你。平台停止运营时，将妥善处理未完成订单与未结算款项，并依法告知用户。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>三、用户内容责任与知识产权</h2>
          <p>你对你发布、上传、提交或通过平台传播的内容（下称「用户内容」）承担相应法律责任，并确保你拥有必要的权利、授权及合法使用依据。用户内容应合法、真实，不侵犯他人知识产权或合法权益。</p>
          <p className="mt-2">平台作为信息服务提供者，不对用户之间独立形成的合作关系、交易关系，以及用户内容的真实性、准确性、完整性作无条件保证，但法律另有规定或平台依法应承担责任的除外。平台发现违法违规、侵权或其他违反本协议的内容时，有权依法采取删除、屏蔽、断开链接、限制展示等措施。因平台自身过错、违法行为或依法应承担的其他责任造成损害的，平台依法承担相应责任。</p>
          <h3 className={h3Class}>3.1 用户内容授权</h3>
          <p>你保留原创内容的合法知识产权。为提供本平台服务，你授予我们一项<strong>非独占、限于提供平台服务所必需范围</strong>的许可，用于对你公开发布的内容进行存储、展示、索引、格式适配及站内传播。未经你另行授权，平台不会将该许可解释为取得你内容的所有权，也不会超出提供平台服务所必要的范围使用相关内容。你删除内容或账号注销后，该许可在合理期限内终止，但法律法规要求留存或已形成的合理缓存除外。</p>
          <h3 className={h3Class}>3.2 平台知识产权</h3>
          <p>本平台的软件、页面设计、标识、文案与汇编作品受知识产权保护。未经书面许可，你不得复制、修改、反向工程或用于商业目的。</p>
        </section>

        <section className={sectionClass} id="moderation">
          <h2 className={h2Class}>四、内容审核、举报与申诉</h2>
          <p>平台有权根据法律法规、监管要求、社区管理规则及平台运营安全需要，对用户发布的内容进行审核。对存在明显违法违规、侵权、欺诈或其他可能损害平台及用户合法权益风险的内容，平台有权采取必要的限制措施。帖子、工具、产品、项目、服务与需求采用「待审核 / 已通过 / 已拒绝 / 已暂停」状态流转；编辑已通过的内容将重新进入待审核。</p>
          <p className="mt-2">你可通过内容详情页的「举报」入口或 {legal.contactEmail} 提交违规线索与侵权通知。我们承诺书前告知的处理流程：在收到举报或通知后 <strong>3 个工作日内</strong>完成审核，并通过站内通知或邮件反馈处理结果。恶意、虚假或批量举报可能影响你的账号使用权。</p>
          <p className="mt-2">你对内容审核、下架或账号处理结果有异议的，可通过上述渠道申诉。平台将在合理期限内核实并处理；存在紧急风险的，可先行采取必要措施，再根据核查结果决定是否恢复相关内容或功能。知识产权投诉需提供权属证明、被侵权内容定位及真实身份信息，平台依法履行通知、转送与处置程序。详见 <Link className="text-brand-600 hover:underline" href="/community-rules">《社区内容管理规则》</Link>。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>五、商业服务与交易规则</h2>
          <p>本平台并非单纯的信息展示与撮合平台。根据实际上线的功能，我们提供 AI 产品展示、服务信息发布、商业需求对接、合作申请、订单管理、支付通道对接及相关技术服务。</p>
          <ul className={listClass}>
            <li>对于通过平台在线支付功能达成的服务订单，平台根据订单页面展示的规则提供订单记录、支付信息处理及相关技术支持，并按公示费率收取技术服务费。</li>
            <li>除平台另行明确承诺外，<strong>平台不当然成为用户之间服务合同的交易相对方</strong>，不代替服务提供者履行服务交付义务，也不对服务质量、交付结果及合作收益作无条件保证。</li>
            <li>用户之间应自行确认交易主体身份、服务内容、交付标准、验收条件及其他交易事项。平台不对用户之间独立形成的合同关系承担当然的保证责任，但依法应承担的责任除外。</li>
            <li>平台可提供订单管理、支付通道对接、退款申请处理及服务商结算等功能。具体支付方式、费率、退款条件与结算规则，以 <Link className="text-brand-600 hover:underline" href="/pricing">《费率说明》</Link>、<Link className="text-brand-600 hover:underline" href="/orders">《订单与交易规则》</Link> 和 <Link className="text-brand-600 hover:underline" href="/refund-policy">《退款与争议处理规则》</Link> 为准。</li>
            <li>在线支付订单的退款申请由平台按照订单规则、双方约定及适用法律处理。平台有权核实订单状态、交易凭证及双方材料，但不得无正当理由拒绝依法应当办理的退款。</li>
            <li>用户应确保其发布的商品、服务及商业需求真实、合法，并具备履行相关交易所需的资质和能力。因用户自身原因导致交易纠纷的，由相关责任方依法承担责任。</li>
            <li>对于平台未提供在线支付功能的合作事项，相关用户应自行协商交易安排，平台仅在实际提供的服务范围内承担相应责任。</li>
            <li>平台提供的 AI 分析、推荐及生成内容仅作为辅助信息，不构成投资、法律、财务或其他专业意见；用户应独立判断并承担决策责任。</li>
          </ul>
          <p className="mt-3"><strong>资金与结算路径：</strong>在线支付功能启用时，买家付款通过第三方支付机构进入平台配置的商户账户；平台记录订单金额、技术服务费与服务商应收金额；退款由平台管理员审核后通过原支付渠道发起；当前服务商款项由平台人工结算，未开通自动分账。上述路径以实际支付渠道配置与资金流水为准。</p>
          <p className="mt-2">用户之间通过平台建立的合作、服务或交易关系，由相关用户自行明确权利义务与履行标准。平台可提供信息协助、投诉转达或争议沟通，但除平台明确承诺或法律另有规定外，不当然承担用户之间合同的履行保证责任。对涉嫌欺诈、违法交易或侵犯他人权益的行为，平台有权依法采取必要措施。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>六、AI 智能助手</h2>
          <p>AI 助手由服务端调用第三方模型服务提供，生成内容可能不准确、不完整或过时。<strong>AI 生成内容仅供参考，不构成投资、法律、医疗、税务或其他专业意见</strong>。你不得利用 AI 助手生成、传播违法违规或侵犯他人权益的内容，不得恶意删除、篡改、伪造或隐匿生成内容标识。平台对输入与输出实施内容安全过滤，并对违规使用采取警示、限制功能或终止服务的措施。</p>
          <p className="mt-2">模型来源、数据流向、生成内容标识与责任边界详见 <Link className="text-brand-600 hover:underline" href="/ai-terms">《AI 服务与数据处理协议》</Link> 与 <Link className="text-brand-600 hover:underline" href="/ai-service-rules">《AI 服务使用规则》</Link>。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>七、平台的责任限制</h2>
          <p>平台将按照适用法律法规及本条款提供服务。由于网络环境、第三方服务、不可抗力、系统维护、技术故障等平台无法合理控制的因素，可能导致服务暂时中断、延迟或部分功能无法使用，平台将在合理范围内采取措施恢复服务。</p>
          <p className="mt-2">对于因用户自身行为、第三方原因或其他不可归责于平台的原因造成的损失，平台在法律允许范围内不承担相应责任。平台不对用户内容、交易履约结果作明示或默示担保。</p>
          <p className="mt-2"><strong>本条不排除或限制平台依法不得排除或限制的责任</strong>，包括因平台故意、重大过失或其他依法不得免责的情形产生的责任。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>八、条款变更与通知</h2>
          <p>平台可以根据法律法规变化、业务调整及服务功能更新等情况修订本条款。对于一般性调整，平台将通过网站公告、页面提示或其他合理方式通知用户。</p>
          <p className="mt-2">对于涉及收费、退款、责任限制、用户权利等<strong>重大权益变更</strong>，平台将依法履行合理的提示、说明及必要的同意程序。修订后的条款将在公布的生效日期起实施；用户在生效后继续使用相关服务的，按照适用法律及具体变更情况确定其效力，依法需要取得用户同意的，平台将另行取得同意。</p>
          <p className="mt-2">用户不同意相关变更的，可以停止使用受影响的服务，并按照平台规则申请注销账号或处理未完成事项。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>九、适用法律与争议解决</h2>
          <p>本条款的订立、生效、解释、履行及争议解决适用中华人民共和国法律。因本条款产生的争议，双方应首先友好协商解决；协商不成的，任何一方均可依法向有管辖权的人民法院提起诉讼。</p>
          <p className="mt-2">联系方式：{legal.operatorName ?? "运营主体待配置"}；邮箱 {legal.contactEmail}{legal.complaintPhone ? `；投诉电话 ${legal.complaintPhone}` : ""}。个人信息相关权利行使见 <Link className="text-brand-600 hover:underline" href="/privacy">《隐私政策》</Link>。</p>
        </section>
      </div>
    </div>
  );
}
