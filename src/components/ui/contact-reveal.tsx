"use client";

import { useState } from "react";
import { Eye, Loader2, Mail, MessageSquare, Phone } from "lucide-react";
import type { UserContact } from "@/types";
import { useToast } from "@/components/ui/toast-provider";

/** 受控联系方式：点击后由服务端校验权限，失败不返回任何联系字段。 */
export function ContactReveal({ endpoint, title, label = "查看联系方式" }: { endpoint: string; title: string; label?: string }) {
  const { toast } = useToast();
  const [contact, setContact] = useState<UserContact | null>(null);
  const [loading, setLoading] = useState(false);

  async function reveal() {
    setLoading(true);
    try {
      const response = await fetch(endpoint, { cache: "no-store" });
      const result = await response.json() as {
        success: boolean;
        data?: { contact: UserContact; ownerName?: string; publisherName?: string };
        error?: { message: string };
      };
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "无法查看");
      setContact(result.data?.contact ?? null);
    } catch (error) {
      toast(error instanceof Error ? error.message : "无法查看", "info");
    } finally {
      setLoading(false);
    }
  }

  const hasContact = contact && (contact.email || contact.phone || contact.wechat);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-semibold text-ink-400">{title}</p>
      {hasContact ? (
        <div className="mt-2 space-y-1.5 text-sm text-ink-800">
          {contact.email ? <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-brand-600" /> {contact.email}</p> : null}
          {contact.phone ? <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-brand-600" /> {contact.phone}</p> : null}
          {contact.wechat ? <p className="flex items-center gap-2"><MessageSquare className="h-4 w-4 text-brand-600" /> 微信：{contact.wechat}</p> : null}
        </div>
      ) : contact ? (
        <p className="mt-2 text-xs text-ink-400">对方尚未填写联系方式，请通过站内消息沟通。</p>
      ) : (
        <button
          type="button"
          onClick={reveal}
          disabled={loading}
          className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Eye className="h-3.5 w-3.5" />}
          {label}
        </button>
      )}
      <p className="mt-2 text-[11px] leading-4 text-ink-400">联系方式仅对发起人或匹配成功的成员展示，平台不会公开展示。</p>
    </div>
  );
}
