"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/toast-provider";

interface ImageUploadProps {
  value: string | null;
  onChange: (url: string | null) => void;
  bucket?: string;
  label: string;
  hint?: string;
}

/** 上传图片到 Supabase Storage（UID 目录隔离，5MB 限制），返回公开 URL。 */
export function ImageUpload({ value, onChange, bucket = "product-assets", label, hint }: ImageUploadProps) {
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast("仅支持图片文件", "info");
    if (file.size > 5 * 1024 * 1024) return toast("图片不能超过 5MB", "info");

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return toast("尚未配置 Supabase，无法上传图片", "info");

    setUploading(true);
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error("请先登录");
      const uid = user.user.id;
      const ext = file.name.split(".").pop()?.replace(/[^a-z0-9]/gi, "") ?? "png";
      const path = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from(bucket).upload(path, file, { cacheControl: "3600", upsert: false });
      if (error) throw new Error(error.message);
      const { data: url } = supabase.storage.from(bucket).getPublicUrl(path);
      onChange(url.publicUrl);
      toast("图片已上传");
    } catch (error) {
      toast(error instanceof Error ? error.message : "上传失败", "info");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <label className="text-sm font-semibold text-ink-700">{label}</label>
      {hint ? <p className="mt-0.5 text-xs text-ink-400">{hint}</p> : null}
      <div className="mt-2 flex items-start gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex h-24 w-32 shrink-0 flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 text-ink-400 transition hover:border-brand-300 hover:text-brand-600 disabled:opacity-50"
        >
          {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
          <span className="mt-1 text-xs">{uploading ? "上传中" : "选择图片"}</span>
        </button>
        {value ? (
          <div className="relative">
            <img loading="lazy" decoding="async" src={value} alt="预览" className="h-24 w-32 rounded-xl border border-slate-200 object-cover" />
            <button type="button" onClick={() => onChange(null)} aria-label="移除图片" className="absolute -right-2 -top-2 rounded-full bg-ink-900 p-1 text-white shadow transition hover:bg-rose-600">
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : null}
      </div>
      <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} className="hidden" aria-label={`上传${label}`} />
    </div>
  );
}

/** 多图上传：用于产品截图，最多 6 张，单张 5MB。 */
export function MultiImageUpload({
  value,
  onChange,
  max = 6,
  label,
  hint,
}: {
  value: string[];
  onChange: (urls: string[]) => void;
  max?: number;
  label: string;
  hint?: string;
}) {
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return toast("尚未配置 Supabase，无法上传图片", "info");

    const remaining = max - value.length;
    if (remaining <= 0) return toast(`最多上传 ${max} 张截图`, "info");
    setUploading(true);
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error("请先登录");
      const urls: string[] = [];
      for (const file of files.slice(0, remaining)) {
        if (!file.type.startsWith("image/")) continue;
        if (file.size > 5 * 1024 * 1024) {
          toast(`${file.name} 超过 5MB，已跳过`, "info");
          continue;
        }
        const ext = file.name.split(".").pop()?.replace(/[^a-z0-9]/gi, "") ?? "png";
        const path = `${user.user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error } = await supabase.storage.from("product-assets").upload(path, file, { cacheControl: "3600", upsert: false });
        if (error) continue;
        const { data } = supabase.storage.from("product-assets").getPublicUrl(path);
        urls.push(data.publicUrl);
      }
      if (urls.length > 0) onChange([...value, ...urls].slice(0, max));
    } catch (error) {
      toast(error instanceof Error ? error.message : "上传失败", "info");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <label className="text-sm font-semibold text-ink-700">{label}</label>
      {hint ? <p className="mt-0.5 text-xs text-ink-400">{hint}</p> : null}
      <div className="mt-2 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading || value.length >= max}
          className="flex h-24 w-32 shrink-0 flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 text-ink-400 transition hover:border-brand-300 hover:text-brand-600 disabled:opacity-50"
        >
          {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
          <span className="mt-1 text-xs">{uploading ? "上传中" : `添加截图 ${value.length}/${max}`}</span>
        </button>
        {value.map((url, index) => (
          <div key={`${url}-${index}`} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img loading="lazy" decoding="async" src={url} alt={`截图 ${index + 1}`} className="h-24 w-32 rounded-xl border border-slate-200 object-cover" />
            <button
              type="button"
              onClick={() => onChange(value.filter((_, i) => i !== index))}
              aria-label={`移除截图 ${index + 1}`}
              className="absolute -right-2 -top-2 rounded-full bg-ink-900 p-1 text-white shadow transition hover:bg-rose-600"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>
      <input ref={inputRef} type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" aria-label={`上传${label}`} />
    </div>
  );
}
