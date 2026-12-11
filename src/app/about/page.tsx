import type { Metadata } from "next";
export const metadata: Metadata = { title: "关于我们", description: "了解 GEEKFORGE 苍鹭创客空间的定位与使命。" };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">About GEEKFORGE</p>
      <h1 className="mt-2 text-3xl font-bold text-ink-900">关于我们</h1>
      <div className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-7 text-sm leading-7 text-ink-700 shadow-card sm:p-9">
        <p>GEEKFORGE（苍鹭创客空间）是面向中国市场的 AI 创业生态社区，致力于把分散的工具、产品、人才与商业需求连接起来，让 AI 创意能够真正落地为产品与生意。</p>
        <h2 className="text-lg font-bold text-ink-900">我们做什么</h2>
        <p>平台围绕六大板块构建：AI 创业社区、AI 工具导航、AI 产品发布、创业项目合作、AI 商业市场与 AI 智能助手。用户可以在这里发现工具、展示产品、交流经验、寻找伙伴、发布需求，并使用 AI 助手提升创业效率。</p>
        <h2 className="text-lg font-bold text-ink-900">我们的原则</h2>
        <p>真实优先：社区内容由真实用户贡献，审核状态与互动数据以服务端记录为准。安全优先：用户权限、数据隔离与敏感操作全部在服务端校验。渐进交付：每个模块完成并验证后再上线，不用静态界面冒充已上线功能。</p>
        <h2 className="text-lg font-bold text-ink-900">联系我们</h2>
        <p>商务合作、内容反馈与问题建议请发送邮件至 geekjianfeng@gmail.com。</p>
        <p>开发者信息：<a href="https://geekheron.space/about.html" target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:underline">geekheron.space/about.html</a></p>
      </div>
    </div>
  );
}
