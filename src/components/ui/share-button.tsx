"use client";

import { Share2 } from "lucide-react";
import { useToast } from "@/components/ui/toast-provider";

export function ShareButton({ title, label = "分享" }: { title: string; label?: string }) {
  const { toast } = useToast();

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // 取消系统分享时回退为复制链接。
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast("链接已复制", "info");
    } catch {
      toast("复制失败，请手动复制地址栏链接", "info");
    }
  }

  return (
    <button type="button" onClick={share} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-ink-600 transition hover:border-brand-300 hover:text-brand-700">
      <Share2 className="h-3.5 w-3.5" /> {label}
    </button>
  );
}
