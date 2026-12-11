import type { Metadata } from "next";
import Link from "next/link";
import { getSiteLegalInfo } from "@/lib/legal/site-info";

export const metadata: Metadata = { title: "AI 服务与数据处理协议", description: "GEEKFORGE AI 智能助手的服务说明、模型来源、数据流向与生成内容标识规则。" };

export default function AiTermsPage() {
  const legal = getSiteLegalInfo();
  const provider = process.env.NEXT_PUBLIC_AI_PROVIDER_NAME?.trim() || null;
  const model = process.env.NEXT_PUBLIC_AI_MODEL_NAME?.trim() || null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">AI Service & Data Processing</p>
      <h1 className="mt-2 text-3xl font-bold text-ink-900">AI 服务与数据处理协议</h1>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-ink-500">
        <span>版本号：{legal.termsVersion}</span>
        <span>生效日期：{legal.effectiveDate}</span>
      </div>

      <div className="mt-8 space-y-7 rounded-2xl border border-slate-200 bg-white p-7 text-sm leading-7 text-ink-700 shadow-card sm:p-9">
        <section>
          <h2 className="text-lg font-bold text-ink-900">一、服务说明</h2>
          <p>AI 智能助手（以下简称「本服务」）利用人工智能技术，为你提供创业建议、竞品分析、商业计划与营销文案等文本生成能力。本服务面向年满 18 周岁的使用者，仅供辅助参考，不替代专业意见。使用边界与禁止用途另见 <Link className="text-brand-600 hover:underline" href="/ai-service-rules">《AI 服务使用规则》</Link>。</p>
          <p className="mt-2">本服务的模型来源信息如下（由运营方据实配置）：模型供应商 <strong>{provider ?? <span className="text-amber-700">待配置</span>}</strong>，模型名称 <strong>{model ?? <span className="text-amber-700">待配置</span>}</strong>。本平台通过 OpenAI 兼容接口在服务端调用，密钥仅存于服务端环境变量，不进入浏览器。</p>
          {!provider || !model ? (
            <p className="mt-2 rounded-lg bg-amber-50 p-3 text-amber-800">模型来源属于应公示事实，未据实配置前显示「待配置」。运营方须确保公示信息与服务端实际调用一致，不得虚构或隐瞒。</p>
          ) : null}
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">二、数据流向与处理</h2>
          <p>为向你返回生成内容，我们会将你输入的提问及必要的对话上下文（通常取最近若干轮）通过服务端传输给上述模型供应商处理。数据传输采用加密通道。我们遵循以下原则：</p>
          <ul className="ml-5 mt-2 list-disc space-y-1">
            <li>仅传输实现对话所必需的内容，不收集与服务无关的个人信息；</li>
            <li>你的对话内容仅用于向你返回结果、生成用量统计与安全审计，<strong>不用于训练模型</strong>；</li>
            <li>对话记录按会话存储并严格按你的账号隔离，你删除会话即删除对应消息；</li>
            <li>我们原则上不向境外传输个人信息；如模型供应商涉及跨境处理，将依法履行告知、单独同意与安全评估义务。</li>
          </ul>
          <p className="mt-2">更完整的个人信息处理说明见 <Link className="text-brand-600 hover:underline" href="/privacy">《隐私政策》</Link>。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">三、生成内容标识规则</h2>
          <p>依据《人工智能生成合成内容标识办法》（2025 年 9 月 1 日施行）及相关强制性国家标准，对本服务生成的文本内容实施标识：</p>
          <ul className="ml-5 mt-2 list-disc space-y-1">
            <li><strong>显式标识：</strong>每条 AI 回复在界面中标注「AI 生成」标签，并在消息旁提示「内容由 AI 生成，请核实」，确保用户明显感知；</li>
            <li><strong>隐式标识：</strong>生成内容在接口返回的结构化元数据中携带 ai_generated、label、provider、model、content_id 等字段，用于传播链路识别与溯源；</li>
            <li><strong>禁止性行为：</strong>你不得恶意删除、篡改、伪造或隐匿上述标识，不得将 AI 生成内容冒充为人工原创或用于生成虚假信息。</li>
          </ul>
          <p className="mt-2">你若将 AI 生成内容发布到本平台社区或对外传播，应主动声明其由 AI 生成，并确保已保留平台添加的标识。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">四、内容安全与违规处置</h2>
          <p>我们对用户输入与生成输出均实施关键词与规则层面的内容安全过滤，并依赖模型供应商的安全能力。发现违法内容时，我们将采取停止生成、停止传输、消除等处置措施，保存记录并依法向主管部门报告；对利用本服务从事违法活动的账号，将采取警示、限制功能、暂停或终止服务等措施。</p>
          <p className="mt-2">内容安全过滤存在局限性，不能保证拦截全部不当内容。你发现违规内容可通过页面举报入口或 {legal.contactEmail} 向我们反馈。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">五、第三方模型供应商管理</h2>
          <p>我们对模型供应商实行准入与持续管理：选择具备合法资质、符合国家有关规定的模型服务；在接入前核验其服务合规性与安全能力；通过接口约定明确双方在数据使用、保密、内容安全与事故处置方面的责任；定期复核供应商资质与服务状态。供应商信息发生变更时，我们将同步更新本页公示。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">六、备案与监管说明</h2>
          <p>根据《生成式人工智能服务管理暂行办法》，利用生成式 AI 技术向境内公众提供生成内容服务的，适用该办法；提供具有舆论属性或社会动员能力的服务的，需依法开展安全评估并履行算法备案手续。本平台是否触发上述义务、以及备案编号，须由运营方结合服务实际形态与主管部门要求确认并据实公示，我们不会在未完成前作出不实声明。</p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-ink-900">七、免责声明</h2>
          <p>AI 生成内容由模型基于概率生成，可能不准确、不完整或过时。<strong>本服务输出不构成投资、法律、医疗、税务等专业意见</strong>，重要决策请自行核实并咨询具备资质的专业人士。因你直接使用或依赖 AI 生成内容所产生的后果，由你自行承担，法律法规另有规定的除外。</p>
        </section>
      </div>
    </div>
  );
}
