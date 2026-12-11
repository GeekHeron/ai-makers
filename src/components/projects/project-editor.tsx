"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, Send } from "lucide-react";
import type { ProjectDetail, ProjectStage } from "@/types";
import { useToast } from "@/components/ui/toast-provider";
import { ContactEditor } from "@/components/ui/contact-editor";

interface ProjectEditorProps {
  initial?: ProjectDetail | null;
  industries: string[];
}

const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-ink-900 outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-50";

const stageOptions: { value: ProjectStage; label: string }[] = [
  { value: "idea", label: "想法阶段" },
  { value: "prototype", label: "原型阶段" },
  { value: "pilot", label: "试点/验证" },
  { value: "growth", label: "增长期" },
];

const defaultIndustries = ["企业服务", "跨境电商", "医疗健康", "AI 教育", "内容创作", "智能制造", "金融科技", "其他"];

export function ProjectEditor({ initial, industries }: ProjectEditorProps) {
  const router = useRouter();
  const { toast } = useToast();
  const isEdit = Boolean(initial);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [stage, setStage] = useState<ProjectStage>(initial?.stage ?? "idea");
  const [industry, setIndustry] = useState(initial?.industry ?? industries[0] ?? "企业服务");
  const [budget, setBudget] = useState(initial?.budget ?? "");
  const [cooperationType, setCooperationType] = useState(initial?.cooperation_type ?? "");
  const [roles, setRoles] = useState((initial?.roles ?? []).join(", "));
  const [techRequirements, setTechRequirements] = useState((initial?.tech_requirements ?? []).join("\n"));
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (title.trim().length < 4) return toast("项目标题至少 4 个字符", "info");
    if (description.trim().length < 10) return toast("项目描述至少 10 个字符", "info");

    const roleList = roles.split(/[,，]/).map((item) => item.trim()).filter(Boolean).slice(0, 12);
    const techList = techRequirements.split(/[\n，,]/).map((item) => item.trim()).filter(Boolean).slice(0, 10);
    const payload = {
      title: title.trim(),
      description: description.trim(),
      stage,
      industry,
      budget: budget.trim() || null,
      cooperation_type: cooperationType.trim() || null,
      roles: roleList,
      tech_requirements: techList,
    };

    setSaving(true);
    try {
      const response = await fetch(isEdit ? `/api/v1/projects/${initial?.id}` : "/api/v1/projects", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as {
        success: boolean;
        data?: { project?: { id: string } };
        message?: string;
        error?: { message: string };
      };
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? result.message ?? "保存失败");

      toast(result.message ?? "已保存");
      const id = result.data?.project?.id ?? initial?.id;
      router.push(id ? `/projects/${id}` : "/projects");
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "保存失败", "info");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <Link href={isEdit && initial ? `/projects/${initial.id}` : "/projects"} className="inline-flex items-center gap-1.5 text-sm text-ink-500 transition hover:text-brand-600"><ArrowLeft className="h-4 w-4" /> 返回</Link>
      <h1 className="mt-6 text-3xl font-bold text-ink-900">{isEdit ? "编辑创业项目" : "发布创业项目"}</h1>
      <p className="mt-2 text-sm text-ink-500">填写项目资料，提交后进入审核队列，通过后即可被其他创客发现并申请合作。</p>

      <form onSubmit={submit} className="mt-8 space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <h2 className="text-lg font-bold text-ink-900">项目信息</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-sm font-semibold text-ink-700">项目标题 <span className="text-rose-500">*</span></label>
              <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} placeholder="例如：面向法律行业的 AI 合同审查助手" className={inputClass} />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-semibold text-ink-700">项目描述 <span className="text-rose-500">*</span></label>
              <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={5000} rows={6} placeholder="介绍项目背景、当前进展、目标与你想解决的问题…" className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-ink-900 outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-50" />
              <p className="mt-1 text-xs text-ink-400">{description.length} / 5000</p>
            </div>
            <div>
              <label className="text-sm font-semibold text-ink-700">项目阶段 <span className="text-rose-500">*</span></label>
              <select value={stage} onChange={(event) => setStage(event.target.value as ProjectStage)} className={inputClass}>
                {stageOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-semibold text-ink-700">所属行业 <span className="text-rose-500">*</span></label>
              <select value={industry} onChange={(event) => setIndustry(event.target.value)} className={inputClass}>
                {Array.from(new Set([...industries, ...defaultIndustries])).map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-semibold text-ink-700">项目预算</label>
              <input value={budget} onChange={(event) => setBudget(event.target.value)} maxLength={80} placeholder="例如：¥30,000 - ¥80,000 / 面议" className={inputClass} />
            </div>
            <div>
              <label className="text-sm font-semibold text-ink-700">合作方式</label>
              <input value={cooperationType} onChange={(event) => setCooperationType(event.target.value)} maxLength={80} placeholder="例如：技术合作 / 资源置换 / 合伙人" className={inputClass} />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-semibold text-ink-700">需要的合作角色（逗号分隔，最多 12 个）</label>
              <input value={roles} onChange={(event) => setRoles(event.target.value)} placeholder="AI 工程师, 后端开发, 产品经理" className={inputClass} />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-semibold text-ink-700">技术要求（每行一条，选填）</label>
              <textarea value={techRequirements} onChange={(event) => setTechRequirements(event.target.value)} rows={4} maxLength={2000} placeholder={"例如：熟悉 RAG 与向量数据库\n有 Node.js / Python 后端经验"} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none transition focus:border-brand-400 focus:bg-white" />
            </div>
          </div>
        </section>

        <div className="flex items-center justify-end gap-3">
          <Link href="/projects" className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-ink-600 transition hover:border-brand-300">取消</Link>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {isEdit ? "保存修改" : "提交审核"}
          </button>
        </div>
      </form>

      <div className="mt-6">
        <ContactEditor hint="仅在你接受合作申请后向对应创客展示" />
      </div>
    </div>
  );
}
