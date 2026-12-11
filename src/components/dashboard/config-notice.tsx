import Link from "next/link";
import { DatabaseZap } from "lucide-react";

export function ConfigNotice() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-brand-100 bg-white p-8 shadow-card">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <DatabaseZap className="h-6 w-6" />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-ink-900">账户系统待配置</h1>
        <p className="mt-3 text-sm leading-7 text-ink-500">
          个人中心需要连接 Supabase 后才能读取真实资料与统计数据。当前未检测到环境变量，因此这里不展示模拟数据，避免把静态界面误认为已完成功能。
        </p>
        <div className="mt-6 rounded-xl bg-slate-50 p-4 text-sm leading-7 text-ink-700">
          <p className="font-semibold text-ink-900">配置步骤</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>创建 Supabase 项目并启用 Email Auth。</li>
            <li>复制 <code className="rounded bg-white px-1 py-0.5 text-xs">.env.example</code> 为 <code className="rounded bg-white px-1 py-0.5 text-xs">.env.local</code>。</li>
            <li>填写 <code className="rounded bg-white px-1 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_URL</code> 与 <code className="rounded bg-white px-1 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>。</li>
            <li>执行 <code className="rounded bg-white px-1 py-0.5 text-xs">supabase/migrations/0001_initial_schema.sql</code> 与 <code className="rounded bg-white px-1 py-0.5 text-xs">seed.sql</code>。</li>
            <li>重启开发服务后注册并登录。</li>
          </ol>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/register" className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">前往注册</Link>
          <Link href="/about" className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700">了解平台</Link>
        </div>
      </div>
    </div>
  );
}
