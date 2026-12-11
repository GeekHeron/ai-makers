"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Camera, Loader2, Save, Trash2 } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/toast-provider";
import type { Profile } from "@/types";
import { cn } from "@/lib/utils";

const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-ink-900 outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-50";

export function ProfileForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url ?? "");
  const [skills, setSkills] = useState((profile.skills ?? []).join(", "));
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  async function uploadAvatar(file: File) {
    if (!file.type.startsWith("image/")) {
      toast("仅支持图片文件", "info");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast("头像不能超过 2MB", "info");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      toast("尚未配置 Supabase，无法上传头像", "info");
      return;
    }
    setUploading(true);
    try {
      const extension = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "png";
      const path = `${profile.id}/${Date.now()}.${extension}`;
      const { error } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type, upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      setAvatarUrl(data.publicUrl);
      toast("头像已上传，点击保存后生效");
    } catch (error) {
      toast(error instanceof Error ? error.message : "头像上传失败", "info");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/v1/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          display_name: displayName,
          username,
          bio: bio.trim() || null,
          avatar_url: avatarUrl || null,
          skills: skills.split(/[,，]/).map((item) => item.trim()).filter(Boolean).slice(0, 12),
        }),
      });
      const result = (await response.json()) as { success: boolean; message?: string; error?: { message: string } };
      if (!response.ok || !result.success) throw new Error(result.error?.message || result.message || "保存失败");
      toast("资料已更新");
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "保存失败", "info");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
      <h2 className="text-lg font-bold text-ink-900">编辑个人资料</h2>
      <p className="mt-1 text-sm text-ink-500">昵称、用户名、简介与头像会展示在你的公开主页。</p>

      <div className="mt-7 flex items-center gap-5">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-brand-500 to-indigo-600 text-2xl font-bold text-white">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img loading="lazy" decoding="async" src={avatarUrl} alt="头像预览" className="h-full w-full object-cover" />
          ) : (
            displayName.slice(0, 1).toUpperCase()
          )}
        </div>
        <div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(event) => event.target.files?.[0] && void uploadAvatar(event.target.files[0])} />
          <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700 disabled:opacity-50">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />} 上传头像
          </button>
          {avatarUrl ? (
            <button type="button" onClick={() => setAvatarUrl("")} className="ml-2 inline-flex items-center gap-1 text-xs text-ink-400 transition hover:text-rose-600">
              <Trash2 className="h-3.5 w-3.5" /> 移除
            </button>
          ) : null}
          <p className="mt-2 text-xs text-ink-400">支持 JPG、PNG、WebP，最大 2MB，文件仅保存在你的 UID 目录下。</p>
        </div>
      </div>

      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-700">昵称</span>
          <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} minLength={2} maxLength={30} required className={inputClass} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-700">用户名</span>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-400">@</span>
            <input value={username} onChange={(event) => setUsername(event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))} minLength={3} maxLength={30} required className={cn(inputClass, "pl-7")} />
          </div>
          <p className="mt-1.5 text-xs text-ink-400">仅字母、数字和下划线；修改后主页地址会变化。</p>
        </label>
      </div>

      <label className="mt-5 block">
        <span className="mb-1.5 flex items-center justify-between text-sm font-medium text-ink-700">
          个人简介 <span className="text-xs font-normal text-ink-400">{bio.length}/300</span>
        </span>
        <textarea value={bio} onChange={(event) => setBio(event.target.value)} maxLength={300} rows={4} placeholder="介绍你的方向、正在做的产品和希望合作的对象…" className={cn(inputClass, "h-auto resize-y py-3 leading-6")} />
      </label>

      <label className="mt-5 block">
        <span className="mb-1.5 block text-sm font-medium text-ink-700">技能标签（逗号分隔，最多 12 个）</span>
        <input value={skills} onChange={(event) => setSkills(event.target.value)} maxLength={400} placeholder="例如：AI 智能体, Node.js, 产品设计" className={inputClass} />
        <p className="mt-1.5 text-xs text-ink-400">展示在公开主页，帮助其他创客找到你。</p>
      </label>

      <div className="mt-7 flex justify-end border-t border-slate-100 pt-5">
        <button type="submit" disabled={saving || uploading} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} 保存修改
        </button>
      </div>
    </form>
  );
}
