"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Loader2, Pencil, Send, UsersRound, X } from "lucide-react";
import type { ProjectApplication, ProjectDetail } from "@/types";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/toast-provider";
import { UserAvatar } from "@/components/ui/user-avatar";
import { ContactReveal } from "@/components/ui/contact-reveal";
import { ShareButton } from "@/components/ui/share-button";
import { ReportButton } from "@/components/ui/report-button";

interface ProjectDetailViewProps {
  project: ProjectDetail;
  applications: ProjectApplication[];
  configured: boolean;
  isLoggedIn: boolean;
}

const stageLabel: Record<string, string> = {
  idea: "想法阶段",
  prototype: "原型阶段",
  pilot: "试点/验证",
  growth: "增长期",
};

function relativeTime(value: string): string {
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  return new Date(value).toLocaleDateString("zh-CN");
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

export function ProjectDetailView({ project: initial, applications: initialApplications, configured, isLoggedIn }: ProjectDetailViewProps) {
  const { toast } = useToast();
  const [project, setProject] = useState(initial);
  const [applications, setApplications] = useState(initialApplications);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deciding, setDeciding] = useState<string | null>(null);

  async function submitApplication(event: React.FormEvent) {
    event.preventDefault();
    if (!configured) return toast("配置 Supabase 后可提交申请", "info");
    if (!isLoggedIn) return toast("请先登录后再申请", "info");
    if (message.trim().length < 5) return toast("申请说明至少 5 个字符", "info");
    setSubmitting(true);
    try {
      const response = await fetch(`/api/v1/projects/${project.id}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: message.trim() }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "提交失败");
      setProject((current) => ({ ...current, applied_by_me: true, applicant_count: current.applicant_count + 1 }));
      setMessage("");
      toast(result.message);
    } catch (error) {
      toast(error instanceof Error ? error.message : "提交失败", "info");
    } finally {
      setSubmitting(false);
    }
  }

  async function withdraw() {
    if (!isLoggedIn) return toast("请先登录", "info");
    setSubmitting(true);
    try {
      const response = await fetch(`/api/v1/projects/${project.id}/apply`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "撤回失败");
      setProject((current) => ({ ...current, applied_by_me: false, applicant_count: Math.max(0, current.applicant_count - 1) }));
      toast(result.message);
    } catch (error) {
      toast(error instanceof Error ? error.message : "撤回失败", "info");
    } finally {
      setSubmitting(false);
    }
  }

  async function decide(application: ProjectApplication, status: "accepted" | "rejected") {
    setDeciding(application.id);
    try {
      const response = await fetch(`/api/v1/projects/${project.id}/applications/${application.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "操作失败");
      setApplications((current) => current.map((item) => item.id === application.id ? { ...item, status } : item));
      toast(result.message);
    } catch (error) {
      toast(error instanceof Error ? error.message : "操作失败", "info");
    } finally {
      setDeciding(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        <Link href="/projects" className="inline-flex items-center gap-1.5 text-sm text-ink-500 transition hover:text-brand-600"><ArrowLeft className="h-4 w-4" /> 返回项目列表</Link>
        <div className="flex items-center gap-2">
          <ShareButton title={project.title} />
          <ReportButton targetType="project" targetId={project.id} isLoggedIn={isLoggedIn} compact />
        </div>
        {project.is_owner ? <Link href={`/projects/${project.id}/edit`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-ink-600 transition hover:border-brand-300 hover:text-brand-700"><Pencil className="h-3.5 w-3.5" /> 编辑项目</Link> : null}
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="border-b border-slate-100 bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 px-6 py-10 sm:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-white/20 px-2.5 py-1 text-xs font-semibold text-white">{stageLabel[project.stage] ?? project.stage}</span>
            <span className="rounded-md bg-white/20 px-2.5 py-1 text-xs font-semibold text-white">{project.industry}</span>
            {project.collaboration_status ? (
              <span className="rounded-md bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                {collaborationLabel[project.collaboration_status] ?? project.collaboration_status}
              </span>
            ) : null}
            {project.status !== "approved" ? <span className="rounded-md bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">审核中 · 仅自己可见</span> : null}
          </div>
          <h1 className="mt-4 text-2xl font-bold text-white sm:text-3xl">{project.title}</h1>
          <p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-7 text-white/85">{project.description}</p>
        </div>
        <div className="grid gap-6 p-6 sm:grid-cols-2 sm:p-8">
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">项目预算</p>
              <p className="mt-1 text-sm font-medium text-ink-800">{project.budget || "面议"}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">合作方式</p>
              <p className="mt-1 text-sm font-medium text-ink-800">{project.cooperation_type || "开放合作"}</p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">发起人</p>
              <p className="mt-1 flex items-center gap-2 text-sm font-medium text-ink-800">
                <UserAvatar src={project.owner?.avatar_url} name={project.owner?.display_name} size="sm" className="h-7 w-7 text-[11px]" />
                {project.owner?.display_name ?? "匿名创客"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">申请人数</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-ink-800"><UsersRound className="h-4 w-4 text-brand-600" /> {project.applicant_count} 人</p>
            </div>
          </div>
        </div>
        {project.roles.length > 0 ? (
          <div className="border-t border-slate-100 px-6 py-5 sm:px-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">寻找的合作角色</p>
            <div className="mt-3 flex flex-wrap gap-2">{project.roles.map((role) => <span key={role} className="rounded-lg bg-slate-50 px-3 py-1.5 text-sm text-ink-700">{role}</span>)}</div>
          </div>
        ) : null}
        {project.tech_requirements && project.tech_requirements.length > 0 ? (
          <div className="border-t border-slate-100 px-6 py-5 sm:px-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">技术要求</p>
            <ul className="mt-3 space-y-1.5 text-sm text-ink-700">
              {project.tech_requirements.map((item) => <li key={item} className="flex gap-2"><span className="text-brand-600">·</span>{item}</li>)}
            </ul>
          </div>
        ) : (
          <div className="border-t border-slate-100 px-6 py-4 sm:px-8">
            <p className="text-xs text-ink-400">技术要求待发起人补充。</p>
          </div>
        )}
      </div>

      {project.is_owner ? (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-ink-900">收到的合作申请</h2>
            <span className="text-xs text-ink-400">共 {applications.length} 份</span>
          </div>
          {applications.length > 0 ? (
            <div className="mt-5 space-y-4">
              {applications.map((application) => (
                <div key={application.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <UserAvatar src={application.applicant?.avatar_url} name={application.applicant?.display_name} size="sm" className="h-8 w-8 text-xs" />
                      <div>
                        <p className="text-sm font-semibold text-ink-800">{application.applicant?.display_name ?? "匿名创客"}</p>
                        <p className="text-xs text-ink-400">@{application.applicant?.username ?? "user"} · {relativeTime(application.created_at)}</p>
                      </div>
                    </div>
                    <span className={cn("rounded-md px-2 py-1 text-[11px] font-semibold", application.status === "accepted" ? "bg-emerald-50 text-emerald-700" : application.status === "rejected" ? "bg-slate-100 text-ink-500" : "bg-amber-50 text-amber-700")}>{statusLabel[application.status] ?? application.status}</span>
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm leading-6 text-ink-600">{application.message}</p>
                  {application.status === "pending" ? (
                    <div className="mt-4 flex gap-2">
                      <button type="button" disabled={deciding === application.id} onClick={() => decide(application, "accepted")} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"><Check className="h-3.5 w-3.5" /> 接受</button>
                      <button type="button" disabled={deciding === application.id} onClick={() => decide(application, "rejected")} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-ink-600 transition hover:border-rose-300 hover:text-rose-600 disabled:opacity-50"><X className="h-3.5 w-3.5" /> 拒绝</button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-5 rounded-xl border border-dashed border-slate-300 py-10 text-center text-sm text-ink-400">还没有收到合作申请。</p>
          )}
          <div className="mt-5">
            <ContactReveal endpoint={`/api/v1/projects/${project.id}/contact`} title="我的联系方式（仅你与已接受成员可见）" />
          </div>
        </section>
      ) : project.status === "approved" ? (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
          <h2 className="text-lg font-bold text-ink-900">{project.applied_by_me ? "你已提交合作申请" : "申请参与这个项目"}</h2>
          <p className="mt-1 text-sm text-ink-500">{project.applied_by_me ? "项目负责人会在个人中心处理你的申请，请留意通知。" : "说明你的能力背景与可以贡献的部分，让项目负责人更了解你。"}</p>
          {project.applied_by_me ? (
            <button type="button" disabled={submitting} onClick={withdraw} className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-ink-600 transition hover:border-rose-300 hover:text-rose-600 disabled:opacity-50">撤回申请</button>
          ) : (
            <form onSubmit={submitApplication} className="mt-5">
              <textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={2000} rows={5} placeholder="例如：我是一名全栈工程师，做过多个 AI SaaS 项目，可以负责后端与模型集成…" className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-ink-800 outline-none transition focus:border-brand-400 focus:bg-white" />
              <div className="mt-2 flex items-center justify-between">
                <p className="text-xs text-ink-400">{message.length} / 2000</p>
                <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50">
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} 提交合作申请
                </button>
              </div>
            </form>
          )}
          {!isLoggedIn ? <p className="mt-3 text-xs text-brand-600"><Link href={`/login?next=/projects/${project.id}`} className="font-semibold">登录</Link> 后可提交合作申请。</p> : null}
          {project.applied_by_me ? (
            <div className="mt-5">
              <ContactReveal endpoint={`/api/v1/projects/${project.id}/contact`} title="发起人联系方式" label="查看发起人联系方式" />
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
