"use client";

import { useEffect, useState } from "react";
import { Loader2, Save, ShieldCheck } from "lucide-react";
import type { UserContact } from "@/types";
import { useToast } from "@/components/ui/toast-provider";

const inputClass =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-ink-900 outline-none transition focus:border-brand-400";

/** 本人联系方式：只写入独立表，公开接口不返回。 */
export function ContactEditor({ hint = "仅在对方申请被你接受后向对方展示" }: { hint?: string }) {
  const { toast } = useToast();
  const [contact, setContact] = useState<UserContact>({ email: null, phone: null, wechat: null });
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/v1/me/contact", { cache: "no-store" })
      .then((response) => response.json())
      .then((result: { success: boolean; data?: { contact: UserContact } }) => {
        if (result.success && result.data?.contact) setContact(result.data.contact);
      })
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, []);

  async function save() {
    setSaving(true);
    try {
      const response = await fetch("/api/v1/me/contact", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(contact),
      });
      const result = await response.json() as { success: boolean; message?: string; error?: { message: string } };
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "保存失败");
      toast(result.message ?? "联系方式已保存", "info");
    } catch (error) {
      toast(error instanceof Error ? error.message : "保存失败", "info");
    } finally {
      setSaving(false);
    }
  }

  function set(key: keyof UserContact, value: string) {
    setContact((current) => ({ ...current, [key]: value.trim() || null }));
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-emerald-600" />
        <h2 className="text-sm font-bold text-ink-900">我的联系方式</h2>
      </div>
      <p className="mt-1 text-xs text-ink-400">{hint}；不填写则对方只能通过站内消息联系。</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <input value={contact.email ?? ""} onChange={(event) => set("email", event.target.value)} type="email" placeholder="邮箱（选填）" aria-label="联系邮箱" className={inputClass} />
        <input value={contact.phone ?? ""} onChange={(event) => set("phone", event.target.value)} placeholder="手机（选填）" aria-label="联系手机" className={inputClass} />
        <input value={contact.wechat ?? ""} onChange={(event) => set("wechat", event.target.value)} placeholder="微信号（选填）" aria-label="联系微信" className={inputClass} />
      </div>
      <div className="mt-3 flex justify-end">
        <button type="button" onClick={save} disabled={saving || !loaded} className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 px-3 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-50 disabled:opacity-50">
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} 保存联系方式
        </button>
      </div>
    </section>
  );
}
