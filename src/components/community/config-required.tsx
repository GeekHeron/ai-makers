import Link from "next/link";
import { DatabaseZap } from "lucide-react";

export function ConfigRequired({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-card">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <DatabaseZap className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-ink-900">{title}</h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-ink-500">
          {description ?? "当前尚未配置 Supabase 环境变量，无法执行数据库写入。请复制 .env.example 为 .env.local 并填入真实配置，再执行数据库 Migration。"}
        </p>
        <Link href="/community" className="mt-6 inline-block rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
          返回社区
        </Link>
      </div>
    </div>
  );
}
