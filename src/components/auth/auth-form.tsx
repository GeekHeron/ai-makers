"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Loader2, LockKeyhole, Mail, UserRound } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Mode = "login" | "register" | "forgot" | "reset";

const copy: Record<Mode, { title: string; subtitle: string; button: string }> = {
  login: { title: "欢迎回来", subtitle: "登录 GEEKFORGE，继续连接创业机会。", button: "登录" },
  register: { title: "创建创客账号", subtitle: "加入中文 AI 创业生态社区，免费开始。", button: "注册并进入社区" },
  forgot: { title: "找回密码", subtitle: "输入注册邮箱，我们将发送重置链接。", button: "发送重置链接" },
  reset: { title: "设置新密码", subtitle: "请输入你的新密码并完成重置。", button: "更新密码" },
};

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const text = copy[mode];

  useEffect(() => {
    const errorFromUrl = new URLSearchParams(window.location.search).get("error");
    if (errorFromUrl) setError(decodeURIComponent(errorFromUrl));
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("尚未配置 Supabase 环境变量。请在 .env.local 中填写 NEXT_PUBLIC_SUPABASE_URL 与 NEXT_PUBLIC_SUPABASE_ANON_KEY 后重试。");
      return;
    }
    setLoading(true);
    try {
      if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        const next = new URLSearchParams(window.location.search).get("next");
        const destination = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
        router.push(destination);
        router.refresh();
      } else if (mode === "register") {
        const { error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/dashboard")}`,
          },
        });
        if (authError) throw authError;
        setMessage("注册成功！请前往邮箱完成验证，然后登录。");
      } else if (mode === "forgot") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?type=recovery`,
        });
        if (authError) throw authError;
        setMessage("重置链接已发送，请查看邮箱。");
      } else {
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;
        setMessage("密码已更新，正在前往登录页…");
        window.setTimeout(() => router.push("/login"), 1200);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "操作失败，请稍后重试。");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-16rem)] max-w-md flex-col justify-center px-4 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-card sm:p-8">
        <Image src="/logo.png" alt="GEEKFORGE Logo" width={96} height={66} className="h-12 w-auto object-contain" />
        <h1 className="mt-5 text-2xl font-bold text-ink-900">{text.title}</h1>
        <p className="mt-2 text-sm text-ink-500">{text.subtitle}</p>

        <form onSubmit={submit} className="mt-7 space-y-4">
          {mode === "register" ? (
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-ink-700">昵称</span>
              <span className="relative block">
                <UserRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  minLength={2}
                  maxLength={30}
                  placeholder="你的称呼"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-50"
                />
              </span>
            </label>
          ) : null}

          {mode !== "reset" ? (
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-ink-700">邮箱</span>
              <span className="relative block">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-50"
                />
              </span>
            </label>
          ) : null}

          {mode === "login" || mode === "register" || mode === "reset" ? (
            <label className="block">
              <span className="mb-1.5 flex items-center justify-between text-sm font-medium text-ink-700">
                {mode === "reset" ? "新密码" : "密码"}
                {mode === "login" ? <Link href="/forgot-password" className="text-xs font-normal text-brand-600 hover:text-brand-700">忘记密码？</Link> : null}
              </span>
              <span className="relative block">
                <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={6}
                  maxLength={128}
                  placeholder="至少 6 位字符"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-50"
                />
              </span>
            </label>
          ) : null}

          {error ? <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700">{error}</p> : null}
          {message ? <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs leading-5 text-emerald-700">{message}</p> : null}

          <button
            type="submit"
            disabled={loading}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {text.button}
            {!loading ? <ArrowRight className="h-4 w-4" /> : null}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-5 text-center text-xs text-ink-500">
          {mode === "login" ? (
            <>还没有账号？<Link href="/register" className="font-semibold text-brand-600 hover:text-brand-700">免费注册</Link></>
          ) : mode === "register" ? (
            <>已有账号？<Link href="/login" className="font-semibold text-brand-600 hover:text-brand-700">立即登录</Link></>
          ) : (
            <Link href="/login" className="font-semibold text-brand-600 hover:text-brand-700">返回登录</Link>
          )}
        </div>
      </div>
    </div>
  );
}
