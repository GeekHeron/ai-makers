import type { Metadata } from "next";
import Link from "next/link";
import { getSiteLegalInfo } from "@/lib/legal/site-info";

export const metadata: Metadata = {
  title: "隐私政策",
  description: "GEEKFORGE · 苍鹭创客空间个人信息保护与隐私政策，说明个人信息收集、使用、存储、共享、出境及用户权利。",
};

const sectionClass = "rounded-2xl border border-slate-200 bg-white p-7 text-sm leading-7 text-ink-700 shadow-card sm:p-9";
const h2Class = "text-lg font-bold text-ink-900";
const h3Class = "mt-4 font-semibold text-ink-900";
const listClass = "ml-5 mt-2 list-disc space-y-1";

export default function PrivacyPage() {
  const legal = getSiteLegalInfo();
  const operator = legal.operatorName ?? "运营主体待配置";

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Privacy Policy</p>
      <h1 className="mt-2 text-3xl font-bold text-ink-900">隐私政策</h1>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-ink-500">
        <span>更新日期：2026 年 11 月 26 日</span>
        <span>生效日期：{legal.effectiveDate}</span>
        <span>版本号：{legal.termsVersion}</span>
        <span>个人信息处理者：{legal.operatorName ?? <span className="text-amber-700">待配置</span>}</span>
      </div>

      <p className="mt-5 text-sm leading-7 text-ink-600">
        “GEEKFORGE · 苍鹭创客空间”及相关服务（以下简称“本平台”），系指由{operator}（以下简称“我们”）运营的 geekforge.space 网站及其提供的 AI 创业社区、AI 工具导航、AI 产品发布、创业项目合作、商业市场、AI 助手等功能。我们依据《中华人民共和国个人信息保护法》（以下简称“《个人信息保护法》”）、《网络安全法》《数据安全法》等法律法规处理您的个人信息。
      </p>
      <p className="mt-3 text-sm leading-7 text-ink-600">
        我们深知个人信息对您的重要性。<strong>我们不会仅因您同意本政策而强制一揽子收集个人信息</strong>；除实现基本业务功能或法律法规要求所必需的信息外，您可以拒绝提供，且不影响其他功能。本政策中涉及您个人信息权益的重要条款以加粗形式提示，请特别关注。
      </p>
      <p className="mt-3 text-sm leading-7 text-ink-600">
        <strong>适用范围：</strong>本政策适用于您通过 geekforge.space 访问和使用本平台服务。若某项服务设有单独隐私政策，以该单独政策为准；本平台链接的第三方网站、应用或服务由其运营者自行承担个人信息处理责任，我们对其隐私实践不承担责任。
      </p>

      <nav className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm leading-7 text-ink-600">
        <p className="font-semibold text-ink-900">本政策将帮助您了解：</p>
        <ol className="ml-5 mt-2 list-decimal space-y-1">
          <li>我们如何收集和使用个人信息，以及处理的合法性基础</li>
          <li>我们如何使用 Cookie 等同类技术</li>
          <li>数据使用涉及的合作方以及转移、公开个人信息</li>
          <li>我们如何存储个人信息（含跨境处理说明）</li>
          <li>我们如何保护个人信息的安全</li>
          <li>自动化决策、个性化推荐与内容展示</li>
          <li>管理您的个人信息</li>
          <li>未成年人使用条款</li>
          <li>隐私政策的修订和通知</li>
          <li>联系我们</li>
        </ol>
      </nav>

      <div className="mt-8 space-y-7">
        <section className={sectionClass}>
          <h2 className={h2Class}>一、我们如何收集和使用个人信息，以及处理的合法性基础</h2>
          <p>我们会按照如下方式收集您在使用服务时主动提供的，以及通过自动化手段收集您在使用功能或接受服务过程中产生的信息。依据《个人信息保护法》第十三条，我们的处理合法性基础包括：取得您的同意、订立或履行您作为一方当事人的合同所必需、履行法定义务、维护您的重大合法权益、公共利益，以及法律法规规定的其他情形。</p>

          <h3 className={h3Class}>1.1 注册、登录</h3>
          <p>当您注册、登录本平台时，我们使用邮箱与密码方式创建和验证账号，并收集您的邮箱地址、登录密码的加密摘要以及登录过程产生的会话标识，用于完成身份验证、保障账号安全与维持登录状态。您可以进一步填写昵称、用户名、头像、个人简介与技能标签，用于向其他用户展示您的公开主页。</p>
          <p className="mt-2"><strong>本平台目前不收集手机号码，不提供运营商一键登录或第三方账号登录。</strong>如未来新增此类功能，我们将另行告知并单独取得您的同意。</p>

          <h3 className={h3Class}>1.2 内容浏览与搜索</h3>
          <p>您可以不登录浏览公开的帖子、AI 工具、产品、创业项目与商业需求，此为“浏览模式”。为提供搜索服务，我们会收集您输入的搜索关键词与必要的访问日志；部分搜索历史与界面偏好可能保存在您的浏览器本地存储中，您可通过浏览器设置清除。</p>

          <h3 className={h3Class}>1.3 发布与互动</h3>
          <ul className={listClass}>
            <li>您发布帖子、评论、产品、工具评价、创业项目、服务或商业需求时，我们会收集您填写的文字、图片、链接等内容，并展示您的用户名、昵称与头像。</li>
            <li>您上传头像或内容图片时，我们仅在您主动选择文件后处理并存储；我们不会在后台静默读取您的设备相册、摄像头或其他系统权限。</li>
            <li>您关注账号、点赞、收藏、分享、提交合作申请或举报内容时，我们会记录互动关系与状态，用于展示互动结果、发送站内通知、处理申请与维护平台秩序。</li>
            <li>其他用户发布的内容中可能包含与您相关的信息（例如在评论或合作说明中提到您的姓名或账号），此类信息由发布者提供，我们将依据本政策处理。</li>
          </ul>

          <h3 className={h3Class}>1.4 受控联系方式与合作撮合</h3>
          <p>为在项目或商业合作撮合成功后方便双方沟通，您可以自愿填写邮箱、手机号或微信号。此类信息保存在独立数据表中，<strong>不会在公开列表、公开主页或任何对所有用户可见的接口中返回</strong>；只有合作发起方本人，以及其合作申请被接受的对方，才可以查看。</p>
          <p className="mt-2">您可以随时修改或删除上述联系方式。若您未填写，双方仍可通过站内通知与平台沟通。</p>

          <h3 className={h3Class}>1.5 AI 助手</h3>
          <p>如您使用 AI 助手进行解读、问答或搜索，我们会收集您主动输入或选中的文本内容与操作指令，并将必要上下文传输给模型服务提供方以生成回复。模型调用密钥仅保存在服务端环境变量中，不会下发到浏览器。</p>
          <p className="mt-2">我们不会将您的输入内容用于本平台自身的产品训练；模型服务商对输入内容的处理受我们与其之间的协议约束，具体见 <Link className="text-brand-600 hover:underline" href="/ai-terms">《AI 服务与数据处理协议》</Link>。请您避免输入敏感个人信息。为履行网络信息安全义务，我们可能在法律法规规定的期限内保留必要的服务使用记录。当前 AI 供应商与模型配置尚未完成，相关功能可能不可用。</p>

          <h3 className={h3Class}>1.6 支付与订单</h3>
          <p>如您购买平台服务，我们会收集订单信息、支付状态、退款记录与必要的交易标识，用于履行合同、完成对账及履行财务与税务法定义务。支付由第三方支付机构处理，<strong>我们不会存储您的银行卡号、有效期、支付密码等支付敏感信息</strong>。当前部分服务仅展示价格信息，在线支付能力取决于支付渠道配置状态。</p>

          <h3 className={h3Class}>1.7 运营安全与审计</h3>
          <p>为保障服务安全稳定运行、防范恶意程序与滥用行为，我们会收集必要的设备与日志信息，包括 IP 地址、浏览器类型与版本、操作系统类型、访问时间、访问路径、操作日志及接口限流记录。我们还使用审计日志记录关键操作（如内容审核、用户角色变更、申请处理），用于安全追溯。该处理基于我们维护平台及用户合法权益的正当利益，并在法律要求时履行法定义务。</p>

          <h3 className={h3Class}>1.8 敏感个人信息</h3>
          <p>根据《个人信息保护法》，敏感个人信息包括生物识别、宗教信仰、特定身份、医疗健康、金融账户、行踪轨迹以及不满十四周岁未成年人的个人信息。<strong>本平台目前不主动收集敏感个人信息</strong>。若未来因特定功能确需收集，我们将事先进行个人信息保护影响评估，向您说明必要性及影响，并取得您的单独同意。</p>

          <h3 className={h3Class}>1.9 收集、使用个人信息目的变更</h3>
          <p>随着业务发展，本平台功能可能调整。若新功能与原功能具有直接或合理关联，我们会在原有目的范围内处理信息；若超出原目的，我们将通过页面提示、交互流程或协议确认等方式另行告知，并在依法需要时重新取得您的同意。</p>

          <h3 className={h3Class}>1.10 无需征得授权同意的法定情形</h3>
          <p>根据法律法规，以下情形中我们收集、使用个人信息无需事先征得您的同意：履行法定义务；与国家安全、国防安全、公共安全、公共卫生、重大公共利益直接相关；与刑事侦查、起诉、审判和判决执行等直接相关；出于维护您或其他个人的生命、财产等重大合法权益但难以取得本人同意；您自行向社会公众公开的信息；从合法公开披露的信息中收集的信息；为订立或履行您作为一方当事人的合同所必需；为维护软件及相关服务安全稳定运行所必需；法律法规规定的其他情形。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>二、我们如何使用 Cookie 等同类技术</h2>
          <p>Cookie 和同类技术是互联网普遍使用的技术。当您使用本平台时，我们可能使用会话 Cookie、本地存储或匿名标识符维持登录状态、保障安全与提升访问体验。</p>
          <ul className={listClass}>
            <li><strong>保障安全与登录：</strong>确认您的登录状态，识别盗用、欺诈或其他不法行为。</li>
            <li><strong>提升访问体验：</strong>记录您的筛选偏好、表单填写状态与搜索历史，减少重复操作。</li>
            <li><strong>排查异常：</strong>记录必要的浏览活动，用于排查崩溃、延迟及服务异常。</li>
          </ul>
          <p className="mt-3">大多数浏览器允许您清除或禁用 Cookie 与本地存储。如您清除，可能无法使用依赖登录状态的功能，但不会影响账号本身的数据。<strong>我们目前不接入第三方广告 SDK，不使用 Cookie 进行跨站广告追踪。</strong></p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>三、数据使用涉及的合作方以及转移、公开个人信息</h2>
          <h3 className={h3Class}>3.1 处理原则</h3>
          <p>我们遵循合法、正当、必要与安全审慎原则选择合作方。对委托处理、共同处理场景，我们会依法签署协议，约定处理目的、期限、方式、信息种类、保护措施及双方权利义务，并对合作方的处理活动进行监督。</p>

          <h3 className={h3Class}>3.2 合作方范围</h3>
          <ul className={listClass}>
            <li><strong>云服务商：</strong>我们目前使用 Supabase 等服务商提供数据库、身份认证、对象存储及邮件送达等基础设施服务，其会在提供服务的必要范围内处理相关数据。</li>
            <li><strong>AI 模型服务商：</strong>在您使用 AI 助手时，为生成回复而处理必要的输入内容与上下文。</li>
            <li><strong>支付机构：</strong>在完成支付、退款与对账时处理订单与支付状态信息；支付敏感信息由支付机构直接处理。</li>
            <li><strong>安全与运维服务商：</strong>在必要范围内处理日志与网络请求信息，用于安全防护与故障排查。</li>
          </ul>

          <h3 className={h3Class}>3.3 转移</h3>
          <p>随着业务持续发展，我们可能发生合并、收购或资产转让，您的个人信息可能因此被转移。发生前述变更时，我们将要求继受方继续履行不低于本政策所载标准的义务；若继受方变更处理目的或方式，我们将依法重新取得您的同意。</p>

          <h3 className={h3Class}>3.4 公开</h3>
          <p>我们不会公开披露您的个人信息，除非法律法规规定或获得您的同意。例外情形包括：对违规账号、欺诈行为进行处罚公告时披露相关账号信息；在平台官方榜单中展示您已公开的主页信息。<strong>您的联系人信息、未公开的申请内容与内部记录不会被公开。</strong></p>

          <h3 className={h3Class}>3.5 依法豁免征得同意的情形</h3>
          <p>在法律规定的情形下，我们向合作方提供或公开披露个人信息无需征得您的同意，包括履行合同所必需、履行法定义务、应对突发公共卫生事件、公共利益新闻报道、处理已合法公开的信息，以及法律法规规定的其他情形。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>四、我们如何存储个人信息（含跨境处理说明）</h2>
          <p>我们使用第三方云服务存储与处理数据。<strong>相关服务的实际数据中心可能位于中华人民共和国境外，因此您的个人信息可能被境外云服务商处理。</strong>我们不会将您的个人信息出售给境外机构，也不会用于本政策所述目的之外的用途。</p>
          <p className="mt-3">如相关处理构成《个人信息保护法》项下的个人信息出境，我们将依法履行告知、个人信息保护影响评估，并根据适用情形通过安全评估、标准合同备案或个人信息保护认证等合法路径；依法需要单独同意的，我们将另行取得您的单独同意。在满足相应法律要求前，我们不会主动向境外提供非必要的个人信息。</p>
          <p className="mt-3">我们仅在实现处理目的所必需的期间内保留个人信息：</p>
          <ul className={listClass}>
            <li>账号信息：在账号存续期间持续保留，以保障登录、查询与账号安全。</li>
            <li>您发布的内容、评论、点赞、收藏与互动记录：在您未删除、未注销账号期间保留，以持续提供社区功能。</li>
            <li>合作申请与联系方式：在合作处理完成后按您的设置保留或由您删除；法律法规另有规定的除外。</li>
            <li>交易与审计记录：出于财务、审计、争议解决及法定义务需要，在法定或合理期限内保留。</li>
          </ul>
          <p className="mt-3">如果您注销账号、主动删除个人信息或超出必要期限，我们将删除或匿名化处理相关信息，法律法规要求保留的除外。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>五、我们如何保护个人信息的安全</h2>
          <p>我们采用传输加密、数据库行级安全策略（RLS）、最小权限原则、服务端密钥隔离与审计日志等措施保护您的个人信息，防止未经授权访问、公开披露、使用、修改、损坏、丢失或泄露。对 AI 助手、跨境处理等高风险活动，我们依法开展个人信息保护影响评估。</p>
          <p className="mt-3">尽管我们已采取合理有效措施，由于技术限制与可能的恶意手段，互联网服务无法保证绝对安全。我们强烈建议使用复杂密码、定期修改密码，且不向他人透露账号密码及相关个人信息。</p>
          <p className="mt-3">我们已制定应急处理预案。若发生或疑似发生个人信息安全事件，我们将立即启动预案，依法向您告知事件基本情况、可能影响、已采取或拟采取的处置措施、您可自主防范和降低风险的建议及补救措施，并按规定向主管部门报告。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>六、自动化决策、个性化推荐与内容展示</h2>
          <p>目前本平台的内容展示主要基于您主动选择的关注关系、分类与标签筛选、发布时间、互动热度等客观信息。<strong>我们目前不进行对个人权益有重大影响的自动化决策，不基于您的个人信息进行自动化广告画像，也不向第三方出售您的偏好数据。</strong></p>
          <p className="mt-3">若未来引入自动化决策或个性化推荐算法，我们将依法说明其运行机制与可能的影响，提供不针对您个人特征的选项或便捷拒绝方式，并对高风险处理开展个人信息保护影响评估。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>七、管理您的个人信息</h2>
          <p>我们重视您对个人信息的控制，并保障您依法享有的查阅、复制、更正、补充、删除、撤回同意、注销账号、投诉举报，以及要求我们说明处理规则的权利。</p>
          <ul className={listClass}>
            <li><strong>查阅与更正：</strong>您可以在「个人中心 → 编辑资料」查看和修改昵称、用户名、头像、简介和技能标签。</li>
            <li><strong>关注管理：</strong>您可以在个人主页的「关注者」「正在关注」列表中查看并取消关注。</li>
            <li><strong>收藏与内容管理：</strong>您可以在「个人中心 → 我的收藏」查看收藏记录；可以删除自己发布的帖子、产品等内容。评论的自助删除功能尚在完善中，如需删除请通过下方邮箱联系我们。</li>
            <li><strong>撤回授权：</strong>您可以随时修改或删除已填写的联系方式；撤回授权后，我们将不再处理对应信息，但不影响撤回前基于授权已进行的处理。</li>
            <li><strong>注销账号：</strong>本平台暂未开放自助注销入口。如需注销，请通过 {legal.contactEmail} 提交申请，我们将核验身份后，在 15 个工作日或法律法规要求的时限内处理；注销后删除或匿名化相关信息，法律法规另有规定的除外。</li>
          </ul>
          <p className="mt-3">如您认为您的个人信息权利受到侵害，或发现相关线索，可通过上述邮箱联系我们。我们将尽快审核，并在验证身份后 <strong>15 个工作日内</strong>予以回复。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>八、未成年人使用条款</h2>
          <p>本平台主要面向成年创客与创业者，不面向未满十四周岁的儿童。若您未满 18 周岁，应在父母或其他监护人监护、指导下共同阅读并同意本政策。若您是未满 14 周岁未成年人的监护人，请为被监护人阅读并决定是否同意。</p>
          <p className="mt-3">我们依据国家法律法规保护未成年人个人信息。<strong>不满十四周岁未成年人的个人信息属于敏感个人信息</strong>，只有在法律允许、监护人明确同意或保护未成年人所必要的情况下才会处理。若我们发现未经可证实的监护人同意收集了未成年人个人信息，将设法尽快删除。监护人可通过本政策载明的联系方式与我们联系。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>九、隐私政策的修订和通知</h2>
          <p>随着业务发展，本政策可能不时更新。修订内容构成本政策的一部分并具有同等效力；未经您明确同意，我们不会削减您依据当前生效版本所享有的权利。</p>
          <p className="mt-3">本政策更新后，我们将在网站发布更新版本，并在生效前通过网站公告或其他适当方式提醒您，以便您及时了解最新版本。本政策适用中华人民共和国法律。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>十、联系我们</h2>
          <p>个人信息处理者：{operator}。</p>
          <p className="mt-2">统一社会信用代码：{legal.unifiedSocialCreditCode ?? "待配置"}。</p>
          <p className="mt-2">联系邮箱：{legal.contactEmail}{legal.complaintPhone ? `；投诉举报电话：${legal.complaintPhone}` : ""}。</p>
          <p className="mt-2">如对本政策有任何疑问、意见或建议，请通过上述方式与我们联系。相关协议另见 <Link className="text-brand-600 hover:underline" href="/terms">《服务条款》</Link>、<Link className="text-brand-600 hover:underline" href="/ai-terms">《AI 服务与数据处理协议》</Link>、<Link className="text-brand-600 hover:underline" href="/ip-policy">《知识产权政策》</Link>。</p>
        </section>
      </div>
    </div>
  );
}
