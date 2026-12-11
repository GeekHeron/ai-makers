import type { Metadata } from "next";
import Link from "next/link";
import { getSiteLegalInfo } from "@/lib/legal/site-info";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "社区内容管理规则",
  description: "GEEKFORGE 社区发帖规范、内容审核、侵权投诉、账号处罚与申诉机制。",
  path: "/community-rules",
});

const sectionClass = "rounded-2xl border border-slate-200 bg-white p-7 text-sm leading-7 text-ink-700 shadow-card sm:p-9";
const h2Class = "text-lg font-bold text-ink-900";

export default function CommunityRulesPage() {
  const legal = getSiteLegalInfo();

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Community Rules</p>
      <h1 className="mt-2 text-3xl font-bold text-ink-900">社区内容管理规则</h1>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-ink-500">
        <span>版本号：{legal.termsVersion}</span>
        <span>生效日期：{legal.effectiveDate}</span>
      </div>

      <div className="mt-8 space-y-7">
        <section className={sectionClass}>
          <h2 className={h2Class}>一、适用范围</h2>
          <p>本规则适用于你在 GEEKFORGE 社区发布的帖子、评论、工具介绍、产品资料、创业项目、服务信息、商业需求及其他内容。本规则为 <Link className="text-brand-600 hover:underline" href="/terms">《服务条款》</Link> 的专项规则。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>二、内容规范</h2>
          <p>你发布的内容应合法、真实，不侵犯他人知识产权或合法权益。禁止发布：</p>
          <ul className="ml-5 mt-2 list-disc space-y-1">
            <li>违法违规、虚假宣传、欺诈、骚扰、歧视、仇恨或煽动性内容；</li>
            <li>侵犯著作权、商标权、肖像权、名誉权、隐私权或商业秘密的内容；</li>
            <li>垃圾营销、恶意引流、刷量刷赞、批量重复发布的内容；</li>
            <li>未经核实、可能误导公众的 AI 生成内容，或未按规定标识的 AI 生成内容。</li>
          </ul>
          <p className="mt-2">你发布内容即确认拥有必要权利与授权，并授予平台为非独占、限于提供服务所必需范围的使用许可；具体见《服务条款》第三条。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>三、审核与处置</h2>
          <p>平台对帖子、评论、工具、产品、项目、服务与需求实行审核，状态包括待审核、已通过、已拒绝与已暂停。编辑已通过内容将重新进入待审核。</p>
          <p className="mt-2">平台可根据法律法规、监管要求、社区规则及运营安全需要，对存在违法违规、侵权、欺诈等风险的内容采取不予通过、隐藏、下架、删除、限制展示等措施。对存在紧急风险的情形，可先行处置再核查。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>四、举报、侵权通知与申诉</h2>
          <p>你发现违规内容，可通过内容详情页「举报」入口或 {legal.contactEmail} 提交线索。平台承诺书前告知的处理流程：收到后 <strong>3 个工作日内</strong>审核并反馈结果；恶意、虚假或批量举报可能影响你的账号使用权。</p>
          <p className="mt-2">知识产权投诉应提供：权属证明、被侵权内容的准确定位、构成侵权的初步证据及投诉人真实身份信息。平台依法履行通知、转送与处置程序。</p>
          <p className="mt-2">你对审核、下架或账号处理结果有异议的，可通过上述渠道申诉。平台将在合理期限内核实并反馈；存在紧急风险的处置不因申诉自动中止。</p>
        </section>

        <section className={sectionClass}>
          <h2 className={h2Class}>五、账号处罚阶梯</h2>
          <p>平台根据违规性质、情节与影响，可采取：警告；内容隐藏、删除或下架；限制发布；暂停部分功能；暂时冻结账号；永久封禁账号。具体账号规则见 <Link className="text-brand-600 hover:underline" href="/terms">《服务条款》</Link> 第二条。</p>
        </section>
      </div>
    </div>
  );
}
