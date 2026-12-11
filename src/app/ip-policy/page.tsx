import type { Metadata } from "next";
import Link from "next/link";
import { getSiteLegalInfo } from "@/lib/legal/site-info";

export const metadata: Metadata = { title: "知识产权与商业广告政策", description: "GEEKFORGE 平台的知识产权保护、侵权投诉与商业广告规范。" };

export default function IpPolicyPage() {
  const legal = getSiteLegalInfo();
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">IP & Advertising Policy</p>
      <h1 className="mt-2 text-3xl font-bold text-ink-900">知识产权与商业广告政策</h1>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-ink-500">
        <span>版本号：{legal.termsVersion}</span>
        <span>生效日期：{legal.effectiveDate}</span>
      </div>

      <div className="mt-8 space-y-7 rounded-2xl border border-slate-200 bg-white p-7 text-sm leading-7 text-ink-700 shadow-card sm:p-9">
        <section>
          <h2 className="text-lg font-bold text-ink-900">一、知识产权保护</h2>
          <p>你在本平台发布的内容、图片、工具与产品资料，应由你拥有合法权利或授权。未经权利人许可，不得发布侵犯他人著作权、商标权、专利权、肖像权、商业秘密等合法权益的内容，不得以他人品牌、商标、标识冒用身份或误导用户。</p>
          <p>你保留自身内容的知识产权，并授予平台为展示、传播与推广服务所必需的有限许可（见 <Link className="text-brand-600 hover:underline" href="/terms">《服务条款》</Link> 第三条）。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">二、侵权投诉与处理</h2>
          <p>权利人认为平台内容侵犯其合法权益的，可通过 {legal.contactEmail} 提交通知，并提供：权利人身份与联系方式、权属证明、被侵权内容的准确定位、构成侵权的初步证据，以及通知真实性的声明。</p>
          <p className="mt-2">平台在核验材料后，依法采取删除、屏蔽、断开链接等必要措施，并将处理结果告知相关方；对错误通知造成损失的，依法追究相应责任。平台遵循「通知—删除—反通知」的处理流程，具体以法律法规规定为准。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">三、商业广告规范</h2>
          <p>平台内的推广、推荐与商业展示内容应真实、合法，符合《中华人民共和国广告法》等规定，不得包含下列内容：</p>
          <ul className="ml-5 mt-2 list-disc space-y-1">
            <li>虚假或者引人误解的内容，夸大效果、虚构数据或用户评价；</li>
            <li>法律、行政法规禁止生产、销售的商品或服务，以及禁止发布广告的内容；</li>
            <li>使用「国家级」「最高级」「最佳」等法律禁止的绝对化用语；</li>
            <li>未经核实的投资回报承诺、收益保证或医疗、金融等专业结论；</li>
            <li>侵犯第三方知识产权或未经授权使用他人名义、形象的内容。</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">四、广告标识与责任</h2>
          <p>付费推广或商业合作内容应以显著方式标明「广告」「推广」或「赞助」等标识，避免用户误认为客观推荐。发布方对广告内容真实性、合法性负责；平台有权对涉嫌违法违规的广告采取下架、限制展示等措施，并依法向主管部门报告。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">五、AI 生成内容的知识产权</h2>
          <p>使用平台 AI 助手生成内容时，你应遵守服务条款与 <Link className="text-brand-600 hover:underline" href="/ai-terms">《AI 服务与数据处理协议》</Link>，不得将 AI 生成内容冒充为他人作品或用于侵犯第三方权益；对外发布时应按标识规则声明其由 AI 生成。</p>
        </section>
      </div>
    </div>
  );
}
