"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Check,
  FileText,
  Loader2,
  Mail,
  Pencil,
  Send,
  ShoppingCart,
  X,
} from "lucide-react";
import type { MarketRequestDetail, RequestApplication, ServiceDetail } from "@/types";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/toast-provider";
import { ContactReveal } from "@/components/ui/contact-reveal";

interface MarketDetailViewProps {
  kind: "service" | "request";
  item: ServiceDetail | MarketRequestDetail;
  applications: RequestApplication[];
  appliedByMe: boolean;
  matchingV2: boolean;
  configured: boolean;
  isLoggedIn: boolean;
  viewerId?: string | null;
  paymentConfigured?: boolean;
}

const statusLabel: Record<string, string> = {
  pending: "待处理",
  accepted: "已接受",
  rejected: "已拒绝",
};
const collaborationLabel: Record<string, string> = {
  open: "招募中",
  in_progress: "对接中",
  matched: "已匹配",
  completed: "已完成",
  closed: "已关闭",
};
const completionLabel: Record<string, string> = {
  not_started: "未开始",
  in_progress: "进行中",
  completed: "已完成",
};

function relativeTime(value: string): string {
  const days = Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000);
  if (days <= 0) return "今天";
  if (days < 30) return `${days} 天前`;
  return `${Math.floor(days / 30)} 个月前`;
}

export function MarketDetailView({
  kind,
  item,
  applications: initialApplications,
  appliedByMe: initialApplied,
  matchingV2,
  configured,
  isLoggedIn,
  viewerId,
  paymentConfigured = false,
}: MarketDetailViewProps) {
  const { toast } = useToast();
  const isService = kind === "service";
  const backHref = isService ? "/market" : "/requests";
  const service = isService ? (item as ServiceDetail) : null;
  const request = !isService ? (item as MarketRequestDetail) : null;
  const owner = isService ? service?.provider : request?.requester;
  const price = isService ? service?.price_info : request?.budget;
  const canBuy = Boolean(service?.price_cents && paymentConfigured && service.status === "approved" && !service.is_owner);

  const [applications, setApplications] = useState(initialApplications);
  const [applied, setApplied] = useState(initialApplied);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deciding, setDeciding] = useState<string | null>(null);
  const [progress, setProgress] = useState({
    collaboration_status: request?.collaboration_status ?? "open",
    completion_status: request?.completion_status ?? "not_started",
  });
  const [savingProgress, setSavingProgress] = useState(false);

  async function submitApplication(event: React.FormEvent) {
    event.preventDefault();
    if (!isLoggedIn) return toast("请先登录后再申请", "info");
    if (message.trim().length < 5) return toast("申请说明至少 5 个字符", "info");
    setSubmitting(true);
    try {
      const response = await fetch(`/api/v1/requests/${item.id}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: message.trim() }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "提交失败");
      setApplied(true);
      setMessage("");
      toast(result.message);
    } catch (error) {
      toast(error instanceof Error ? error.message : "提交失败", "info");
    } finally {
      setSubmitting(false);
    }
  }

  async function withdraw() {
    setSubmitting(true);
    try {
      const response = await fetch(`/api/v1/requests/${item.id}/apply`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "撤回失败");
      setApplied(false);
      toast(result.message);
    } catch (error) {
      toast(error instanceof Error ? error.message : "撤回失败", "info");
    } finally {
      setSubmitting(false);
    }
  }

  async function decide(application: RequestApplication, status: "accepted" | "rejected") {
    setDeciding(application.id);
    try {
      const response = await fetch(`/api/v1/requests/${item.id}/applications/${application.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "操作失败");
      setApplications((current) => current.map((row) => row.id === application.id ? { ...row, status } : row));
      if (status === "accepted") setProgress((current) => ({ ...current, collaboration_status: "matched" }));
      toast(result.message);
    } catch (error) {
      toast(error instanceof Error ? error.message : "操作失败", "info");
    } finally {
      setDeciding(null);
    }
  }

  async function saveProgress() {
    setSavingProgress(true);
    try {
      const response = await fetch(`/api/v1/requests/${item.id}/progress`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(progress),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "保存失败");
      toast(result.message);
    } catch (error) {
      toast(error instanceof Error ? error.message : "保存失败", "info");
    } finally {
      setSavingProgress(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between gap-3">
        <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm text-ink-500 transition hover:text-brand-600">
          <ArrowLeft className="h-4 w-4" /> 返回{isService ? "商业市场" : "需求大厅"}
        </Link>
        {item.is_owner ? <Link href={`/market/${item.id}/edit`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-ink-600 transition hover:border-brand-300 hover:text-brand-700"><Pencil className="h-3.5 w-3.5" /> 编辑</Link> : null}
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="border-b border-slate-100 bg-gradient-to-br from-indigo-600 via-blue-600 to-sky-700 px-6 py-10 sm:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-white/20 px-2.5 py-1 text-xs font-semibold text-white">
              {isService ? <BriefcaseBusiness className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
              {isService ? "AI 服务" : "商业需求"}
            </span>
            <span className="rounded-md bg-white/20 px-2.5 py-1 text-xs font-semibold text-white">{item.category}</span>
            {request?.collaboration_status ? (
              <span className="rounded-md bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                {collaborationLabel[request.collaboration_status] ?? request.collaboration_status}
              </span>
            ) : null}
            {item.status !== "approved" ? <span className="rounded-md bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">审核中 · 仅自己可见</span> : null}
          </div>
          <h1 className="mt-4 text-2xl font-bold text-white sm:text-3xl">{item.title}</h1>
        </div>
        <div className="grid gap-6 p-6 sm:grid-cols-2 sm:p-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">{isService ? "价格" : "预算范围"}</p>
            <p className="mt-1 text-base font-semibold text-brand-700">{price || (isService ? "价格面议" : "预算面议")}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">{isService ? "服务商" : "发布方"}</p>
            <div className="mt-1 flex items-center gap-2 text-sm font-medium text-ink-800">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-[11px] font-semibold text-brand-700">{(owner?.display_name ?? "创").slice(0, 1)}</span>
              {owner?.display_name ?? "匿名创客"}
              {owner && "username" in owner && owner.username ? (
                <Link href={`/u/${owner.username}`} className="text-xs font-medium text-brand-600 hover:underline">主页</Link>
              ) : null}
            </div>
          </div>
          {request ? (
            <>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">项目周期</p>
                <p className="mt-1 text-sm font-medium text-ink-800">{request.project_duration || "待双方协商"}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">完成状态</p>
                <p className="mt-1 text-sm font-medium text-ink-800">{completionLabel[request.completion_status ?? "not_started"] ?? "未开始"}</p>
              </div>
            </>
          ) : null}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">发布时间</p>
            <p className="mt-1 text-sm font-medium text-ink-800">{new Date(item.created_at).toLocaleDateString("zh-CN")}</p>
          </div>
        </div>
        <div className="border-t border-slate-100 px-6 py-8 sm:px-8">
          <h2 className="text-lg font-bold text-ink-900">{isService ? "服务介绍" : "需求描述"}</h2>
          <p className="mt-4 whitespace-pre-line text-sm leading-7 text-ink-600">{item.description}</p>
          {request && request.tech_requirements && request.tech_requirements.length > 0 ? (
            <div className="mt-6">
              <h3 className="text-sm font-bold text-ink-900">技术要求</h3>
              <ul className="mt-2 space-y-1.5 text-sm text-ink-600">
                {request.tech_requirements.map((tech) => <li key={tech} className="flex gap-2"><span className="text-brand-600">·</span>{tech}</li>)}
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      {isService ? (
        <>
          <div className="mt-8 flex flex-wrap items-center gap-4 rounded-2xl border border-brand-100 bg-brand-50/60 px-6 py-5">
            <div className="flex-1">
              <p className="text-sm font-semibold text-brand-900">{canBuy ? "准备好开始合作了吗？" : "对这些内容感兴趣？"}</p>
              <p className="mt-1 text-xs leading-5 text-brand-800">
                {canBuy
                  ? `在线支付 ¥${((service?.price_cents ?? 0) / 100).toFixed(2)}，平台按订单金额收取服务费。`
                  : "平台仅提供信息展示与撮合，不含资金托管或交易担保。"}
              </p>
            </div>
            {canBuy ? (
              <Link href={viewerId ? `/checkout/${item.id}` : `/login?next=${encodeURIComponent(`/checkout/${item.id}`)}`} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
                <ShoppingCart className="h-4 w-4" /> {viewerId ? "立即购买" : "登录后购买"}
              </Link>
            ) : (
              <a href={`mailto:geekjianfeng@gmail.com?subject=${encodeURIComponent("服务咨询")}`} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
                <Mail className="h-4 w-4" /> 联系平台
              </a>
            )}
          </div>
          <p className="mt-4 text-center text-xs text-ink-400">平台目前仅对部分服务开放在线支付；其他服务为信息展示与撮合。</p>
        </>
      ) : (
        <>
          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
            <h2 className="text-lg font-bold text-ink-900">服务商申请</h2>
            {!matchingV2 ? (
              <p className="mt-3 rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-ink-400">
                申请与匹配流程需执行 0009 迁移后启用。
              </p>
            ) : item.is_owner ? (
              <>
                <p className="mt-1 text-sm text-ink-500">处理服务商申请，接受后对方才可查看你的联系方式。</p>
                {applications.length > 0 ? (
                  <div className="mt-5 space-y-4">
                    {applications.map((application) => (
                      <div key={application.id} className="rounded-xl border border-slate-200 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-ink-800">
                            {application.applicant?.display_name ?? "匿名创客"}
                            <span className="ml-2 text-xs font-normal text-ink-400">{relativeTime(application.created_at)}</span>
                          </span>
                          <span className={cn("rounded-md px-2 py-1 text-[11px] font-semibold", application.status === "accepted" ? "bg-emerald-50 text-emerald-700" : application.status === "rejected" ? "bg-slate-100 text-ink-500" : "bg-amber-50 text-amber-700")}>
                            {statusLabel[application.status] ?? application.status}
                          </span>
                        </div>
                        <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink-600">{application.message}</p>
                        {application.status === "pending" ? (
                          <div className="mt-3 flex gap-2">
                            <button type="button" disabled={deciding === application.id} onClick={() => decide(application, "accepted")} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"><Check className="h-3.5 w-3.5" /> 接受</button>
                            <button type="button" disabled={deciding === application.id} onClick={() => decide(application, "rejected")} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-ink-600 transition hover:border-rose-300 hover:text-rose-600 disabled:opacity-50"><X className="h-3.5 w-3.5" /> 拒绝</button>
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : <p className="mt-5 rounded-xl border border-dashed border-slate-300 py-8 text-center text-sm text-ink-400">还没有服务商申请。</p>}
                <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                  <h3 className="text-sm font-bold text-ink-900">合作进度</h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <select value={progress.collaboration_status} onChange={(event) => setProgress((current) => ({ ...current, collaboration_status: event.target.value }))} className="h-10 rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-brand-400" aria-label="合作状态">
                      {Object.entries(collaborationLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                    <select value={progress.completion_status} onChange={(event) => setProgress((current) => ({ ...current, completion_status: event.target.value }))} className="h-10 rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-brand-400" aria-label="完成状态">
                      {Object.entries(completionLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </div>
                  <button type="button" onClick={saveProgress} disabled={savingProgress} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50">
                    {savingProgress ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} 保存进度
                  </button>
                </div>
                <div className="mt-5">
                  <ContactReveal endpoint={`/api/v1/requests/${item.id}/contact`} title="我的联系方式（仅你与已接受服务商可见）" />
                </div>
              </>
            ) : (
              <>
                <p className="mt-1 text-sm text-ink-500">{applied ? "你已提交申请，请留意通知。" : "说明你的能力与交付经验，让需求方更了解你。"}</p>
                {applied ? (
                  <button type="button" disabled={submitting} onClick={withdraw} className="mt-5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-ink-600 transition hover:border-rose-300 hover:text-rose-600 disabled:opacity-50">撤回申请</button>
                ) : (
                  <form onSubmit={submitApplication} className="mt-5">
                    <textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={5} maxLength={2000} placeholder="例如：我们团队做过多个企业 AI 工作流项目，可在 4 周内交付…" className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-brand-400 focus:bg-white" />
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-xs text-ink-400">{message.length} / 2000</span>
                      <button type="submit" disabled={submitting || !configured || !isLoggedIn} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50">
                        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} 提交服务申请
                      </button>
                    </div>
                  </form>
                )}
                {!isLoggedIn ? <p className="mt-3 text-xs text-brand-600"><Link href={`/login?next=/market/${item.id}`} className="font-semibold">登录</Link> 后可申请该需求。</p> : null}
                {applied ? (
                  <div className="mt-5">
                    <ContactReveal endpoint={`/api/v1/requests/${item.id}/contact`} title="需求方联系方式" label="查看需求方联系方式" />
                  </div>
                ) : null}
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
