import Link from "next/link";
import { ArrowLeft, Clock3, Hammer, ShieldCheck } from "lucide-react";

interface ComingSoonProps {
  title: string;
  description: string;
  phase: string;
  features: string[];
  backHref?: string;
  backLabel?: string;
}

export function ComingSoon({ title, description, phase, features, backHref = "/", backLabel = "首页" }: ComingSoonProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
      <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm text-ink-500 transition hover:text-brand-700">
        <ArrowLeft className="h-4 w-4" /> 返回{backLabel}
      </Link>
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-card sm:p-12">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <Hammer className="h-7 w-7" />
        </span>
        <p className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
          <Clock3 className="h-3.5 w-3.5" /> 计划于{phase}交付
        </p>
        <h1 className="mt-4 text-2xl font-bold text-ink-900 sm:text-3xl">{title}</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-ink-500">{description}</p>
        <div className="mt-8 rounded-xl bg-slate-50 p-5 text-left">
          <p className="text-sm font-semibold text-ink-800">该模块将包含：</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {features.map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-sm text-ink-600">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> {feature}
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-6 text-xs leading-5 text-ink-400">
          此页面明确标识为待开发模块，不会以静态界面冒充已上线功能。数据库结构、RLS 策略与 API 规范已在工程中提前定义。
        </p>
        <Link href="/" className="mt-6 inline-flex rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
          返回首页
        </Link>
      </div>
    </div>
  );
}
