import type { Metadata } from "next";
import Link from "next/link";
import { getSiteLegalInfo } from "@/lib/legal/site-info";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "AI 服务使用规则",
  description: "GEEKFORGE AI 助手的使用边界、禁止用途、输入责任、输出责任与平台管理措施。",
  path: "/ai-service-rules",
});

export default function AiServiceRulesPage() {
  const legal = getSiteLegalInfo();

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">AI Service Rules</p>
      <h1 className="mt-2 text-3xl font-bold text-ink-900">AI 服务使用规则</h1>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-ink-500">
        <span>版本号：{legal.termsVersion}</span>
        <span>生效日期：{legal.effectiveDate}</span>
      </div>

      <div className="mt-8 space-y-7 rounded-2xl border border-slate-200 bg-white p-7 text-sm leading-7 text-ink-700 shadow-card sm:p-9">
        <section>
          <h2 className="text-lg font-bold text-ink-900">一、输出不保证绝对准确</h2>
          <p>AI 生成内容由模型基于概率生成，可能不准确、不完整或过时。<strong>本平台不保证 AI 输出适合任何特定用途</strong>。涉及法律、医疗、投资、财务、税务等专业事项时，AI 输出不能替代具备资质专业人士的判断，重要决策请自行核实并咨询专业人士。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">二、禁止用途</h2>
          <p>你不得利用本平台 AI 功能实施下列行为：</p>
          <ul className="ml-5 mt-2 list-disc space-y-1">
            <li>生成、传播违法违规或侵犯他人合法权益的内容；</li>
            <li>生成虚假信息、欺诈话术、恶意软件、攻击性代码或其他有害内容；</li>
            <li>伪造、删除、篡改或隐匿 AI 生成内容标识，冒充人工原创；</li>
            <li>绕过安全过滤、滥用接口、批量抓取或对平台进行技术攻击。</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">三、用户输入责任</h2>
          <p>你应对输入内容的合法性负责，并确保有权提交相关内容。请避免在输入中包含他人个人信息、商业秘密或其他敏感信息。因你输入违法内容或不当使用输出造成的后果，由你依法承担相应责任。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">四、平台管理措施</h2>
          <p>平台可基于安全、合规、服务质量与模型能力需要，对 AI 功能进行必要管理，包括内容安全过滤、限制调用频率、暂停部分功能或终止对违规账号的服务。模型来源、数据流向与生成内容标识规则，见 <Link className="text-brand-600 hover:underline" href="/ai-terms">《AI 服务与数据处理协议》</Link>。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">五、与其他规则的关系</h2>
          <p>本规则为 <Link className="text-brand-600 hover:underline" href="/terms">《服务条款》</Link> 的专项规则。你使用 AI 功能时，还应遵守 <Link className="text-brand-600 hover:underline" href="/community-rules">《社区内容管理规则》</Link> 与 <Link className="text-brand-600 hover:underline" href="/privacy">《隐私政策》</Link>。反馈与投诉请联系 {legal.contactEmail}。</p>
        </section>
      </div>
    </div>
  );
}
