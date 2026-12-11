"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyRound, Loader2, LogOut, ShieldOff } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/toast-provider";
import type { Profile } from "@/types";

const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-ink-900 outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-50";

export function SettingsForm({ profile, email }: { profile: Profile; email: string | null }) {
  const router = useRouter();
  const { toast } = useToast();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    if (password.length < 6) {
      toast("新密码至少 6 位字符", "info");
      return;
    }
    if (password !== confirmPassword) {
      toast("两次输入的密码不一致", "info");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      toast("尚未配置 Supabase", "info");
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPassword("");
      setConfirmPassword("");
      toast("密码已更新");
    } catch (error) {
      toast(error instanceof Error ? error.message : "更新密码失败", "info");
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setSigningOut(true);
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  async function signOutOthers() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase.auth.signOut({ scope: "others" });
    toast(error ? error.message : "其他设备已退出登录", error ? "info" : "success");
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <h2 className="text-lg font-bold text-ink-900">账号信息</h2>
        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs text-ink-400">登录邮箱</dt><dd className="mt-1 font-medium text-ink-800">{email ?? "未绑定"}</dd></div>
          <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs text-ink-400">用户 ID</dt><dd className="mt-1 truncate font-mono text-xs text-ink-600">{profile.id}</dd></div>
        </dl>
      </section>

      <form onSubmit={changePassword} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-brand-600" />
          <h2 className="text-lg font-bold text-ink-900">修改密码</h2>
        </div>
        <p className="mt-1 text-sm text-ink-500">修改后当前会话保持登录，其他设备需要重新登录。</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-700">新密码</span>
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} maxLength={128} placeholder="至少 6 位字符" className={inputClass} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-700">确认新密码</span>
            <input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={6} maxLength={128} placeholder="再次输入新密码" className={inputClass} />
          </label>
        </div>
        <div className="mt-5 flex justify-end">
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} 更新密码
          </button>
        </div>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="flex items-center gap-2">
          <ShieldOff className="h-5 w-5 text-ink-500" />
          <h2 className="text-lg font-bold text-ink-900">会话与退出</h2>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={signOutOthers} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-ink-700 transition hover:border-brand-300 hover:text-brand-700">退出其他设备</button>
          <button type="button" onClick={signOut} disabled={signingOut} className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-60">
            <LogOut className="h-4 w-4" /> 退出当前账号
          </button>
        </div>
        <p className="mt-4 text-xs leading-5 text-ink-400">注销账号涉及内容归档与数据合规流程，暂未开放；如需协助请联系 geekjianfeng@gmail.com。</p>
      </section>
    </div>
  );
}
