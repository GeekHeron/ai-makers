"use client";

import { useRef, useState } from "react";
import { Bold, Code2, Eye, Heading2, ImagePlus, Italic, Link2, List, Pencil, Quote } from "lucide-react";
import { MarkdownContent } from "@/components/community/markdown-content";
import { useToast } from "@/components/ui/toast-provider";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  minHeight?: number;
}

export function MarkdownEditor({ value, onChange, minHeight = 360 }: MarkdownEditorProps) {
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [uploading, setUploading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  function wrap(before: string, after: string, placeholder: string) {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end) || placeholder;
    const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }

  function prefix(linePrefix: string, placeholder: string) {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const selected = value.slice(start, textarea.selectionEnd) || placeholder;
    const next = `${value.slice(0, lineStart)}${linePrefix}${selected}${value.slice(textarea.selectionEnd)}`;
    onChange(next);
    requestAnimationFrame(() => textarea.focus());
  }

  async function uploadImage(file: File) {
    if (!file.type.startsWith("image/")) {
      toast("仅支持图片文件", "info");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast("图片不能超过 5MB", "info");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      toast("尚未配置 Supabase，无法上传图片", "info");
      return;
    }
    setUploading(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("请先登录");
      const extension = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "") || "png";
      const path = `${userData.user.id}/${Date.now()}.${extension}`;
      const { error } = await supabase.storage.from("post-images").upload(path, file, { contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from("post-images").getPublicUrl(path);
      onChange(`${value}\n\n![图片描述](${data.publicUrl})\n`);
      toast("图片已插入正文");
    } catch (error) {
      toast(error instanceof Error ? error.message : "图片上传失败", "info");
    } finally {
      setUploading(false);
      if (imageRef.current) imageRef.current.value = "";
    }
  }

  const tools = [
    { icon: Heading2, label: "二级标题", action: () => prefix("## ", "小标题") },
    { icon: Bold, label: "加粗", action: () => wrap("**", "**", "加粗文字") },
    { icon: Italic, label: "斜体", action: () => wrap("*", "*", "斜体文字") },
    { icon: Link2, label: "链接", action: () => wrap("[", "](https://example.com)", "链接文字") },
    { icon: Code2, label: "行内代码", action: () => wrap("`", "`", "代码") },
    { icon: List, label: "列表", action: () => prefix("- ", "列表项") },
    { icon: Quote, label: "引用", action: () => prefix("> ", "引用内容") },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-50">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
        <div className="flex flex-wrap items-center gap-1">
          {tools.map(({ icon: Icon, label, action }) => (
            <button
              key={label}
              type="button"
              title={label}
              aria-label={label}
              onClick={action}
              className="rounded-lg p-1.5 text-ink-500 transition hover:bg-white hover:text-brand-700"
            >
              <Icon className="h-4 w-4" />
            </button>
          ))}
          <span className="mx-1 h-4 w-px bg-slate-200" />
          <input
            ref={imageRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => event.target.files?.[0] && void uploadImage(event.target.files[0])}
          />
          <button
            type="button"
            title="插入图片"
            aria-label="插入图片"
            onClick={() => imageRef.current?.click()}
            disabled={uploading}
            className="rounded-lg p-1.5 text-ink-500 transition hover:bg-white hover:text-brand-700 disabled:opacity-50"
          >
            <ImagePlus className="h-4 w-4" />
          </button>
        </div>
        <div className="flex rounded-lg bg-white p-0.5 ring-1 ring-slate-200">
          <button
            type="button"
            onClick={() => setTab("write")}
            className={cn("inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition", tab === "write" ? "bg-brand-600 text-white" : "text-ink-500 hover:text-brand-700")}
          >
            <Pencil className="h-3.5 w-3.5" /> 编辑
          </button>
          <button
            type="button"
            onClick={() => setTab("preview")}
            className={cn("inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition", tab === "preview" ? "bg-brand-600 text-white" : "text-ink-500 hover:text-brand-700")}
          >
            <Eye className="h-3.5 w-3.5" /> 预览
          </button>
        </div>
      </div>

      {tab === "write" ? (
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={"用 Markdown 写下你的经验、观点或复盘…\n\n支持标题、列表、代码块、链接与图片。"}
          style={{ minHeight }}
          className="block w-full resize-y bg-white px-4 py-3 font-mono text-sm leading-7 text-ink-900 outline-none placeholder:text-ink-400"
        />
      ) : (
        <div className="px-4 py-4" style={{ minHeight }}>
          {value.trim() ? (
            <MarkdownContent content={value} />
          ) : (
            <p className="text-sm text-ink-400">还没有内容，切换到编辑开始写作。</p>
          )}
        </div>
      )}
    </div>
  );
}
