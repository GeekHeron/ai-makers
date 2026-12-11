"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  Bot,
  Loader2,
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import type { AiConversation, AiMessage } from "@/types";
import { cn } from "@/lib/utils";
import { MarkdownContent } from "@/components/community/markdown-content";
import { useToast } from "@/components/ui/toast-provider";

interface AssistantChatProps {
  initialConversations: AiConversation[];
  isLoggedIn: boolean;
  aiConfigured: boolean;
}

const QUICK_PROMPTS = [
  { icon: "💡", label: "创业点子", prompt: "我有一个 AI 创业想法，请帮我分析可行性和潜在风险。" },
  { icon: "📊", label: "竞品分析", prompt: "请帮我梳理一个 AI SaaS 产品的竞品分析框架，应该关注哪些维度？" },
  { icon: "📝", label: "商业计划书", prompt: "请给我一份 AI 创业项目商业计划书的目录结构和每部分写作要点。" },
  { icon: "🎯", label: "营销文案", prompt: "帮我写一段面向中小企业主的 AI 工具推广文案，突出降本增效。" },
];

function formatTime(value: string): string {
  return new Date(value).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function AssistantChat({ initialConversations, isLoggedIn, aiConfigured }: AssistantChatProps) {
  const { toast } = useToast();
  const [conversations, setConversations] = useState(initialConversations);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [input, setInput] = useState("");
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadConversation = useCallback(async (id: string) => {
    setActiveId(id);
    setLoadingHistory(true);
    try {
      const response = await fetch(`/api/v1/ai/conversations/${id}`);
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "加载失败");
      setMessages(result.data.messages ?? []);
    } catch (error) {
      toast(error instanceof Error ? error.message : "加载失败", "info");
    } finally {
      setLoadingHistory(false);
    }
  }, [toast]);

  async function newConversation() {
    abortRef.current?.abort();
    setActiveId(null);
    setMessages([]);
    setInput("");
  }

  async function removeConversation(id: string, event: React.MouseEvent) {
    event.stopPropagation();
    if (!window.confirm("确定删除这个会话吗？相关消息将一并删除。")) return;
    try {
      const response = await fetch(`/api/v1/ai/conversations/${id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error?.message ?? "删除失败");
      setConversations((current) => current.filter((item) => item.id !== id));
      if (activeId === id) {
        setActiveId(null);
        setMessages([]);
      }
      toast("会话已删除");
    } catch (error) {
      toast(error instanceof Error ? error.message : "删除失败", "info");
    }
  }

  async function send(content: string) {
    const text = content.trim();
    if (!text || streaming) return;
    if (!isLoggedIn) return toast("请先登录后再使用 AI 助手", "info");
    if (!aiConfigured) return toast("AI 模型尚未配置，请联系管理员", "info");

    setInput("");
    setStreaming(true);

    // 乐观追加用户消息（临时 id，后面用 meta 校正）。
    const tempUser: AiMessage = {
      id: `temp-user-${Date.now()}`,
      conversation_id: activeId ?? "",
      role: "user",
      content: text,
      tokens_used: 0,
      created_at: new Date().toISOString(),
    };
    setMessages((current) => [...current, tempUser]);
    const assistantTempId = `temp-assistant-${Date.now()}`;
    setMessages((current) => [...current, {
      id: assistantTempId,
      conversation_id: activeId ?? "",
      role: "assistant",
      content: "",
      tokens_used: 0,
      created_at: new Date().toISOString(),
    }]);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/v1/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversation_id: activeId ?? undefined, content: text }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error?.message ?? "请求失败");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let metaApplied = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let boundary: number;
        while ((boundary = buffer.indexOf("\n\n")) !== -1) {
          const rawEvent = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          for (const line of rawEvent.split("\n")) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const data = trimmed.slice(5).trim();
            if (data === "[DONE]") continue;
            let event: { delta?: string; meta?: {
              conversationId: string;
              userMessageId: string;
              assistantMessageId: string;
              title: string;
              createdConversation: boolean;
            }; error?: string } | null = null;
            try {
              event = JSON.parse(data);
            } catch {
              continue;
            }
            if (event?.delta) {
              setMessages((current) => current.map((message) =>
                message.id === assistantTempId ? { ...message, content: message.content + event!.delta } : message,
              ));
            }
            if (event?.meta) {
              const meta = event.meta;
              if (!metaApplied) {
                metaApplied = true;
                setMessages((current) => current.map((message) => {
                  if (message.id === tempUser.id) return { ...message, id: meta.userMessageId, conversation_id: meta.conversationId };
                  if (message.id === assistantTempId) return { ...message, id: meta.assistantMessageId || assistantTempId, conversation_id: meta.conversationId };
                  return message;
                }));
                setActiveId(meta.conversationId);
                if (meta.createdConversation) {
                  setConversations((current) => [{
                    id: meta.conversationId,
                    title: meta.title,
                    user_id: "",
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                  }, ...current]);
                } else {
                  setConversations((current) => current.map((item) =>
                    item.id === meta.conversationId ? { ...item, updated_at: new Date().toISOString() } : item,
                  ));
                }
              }
            }
            if (event?.error) throw new Error(event.error);
          }
        }
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        toast("已停止生成", "info");
      } else {
        toast(error instanceof Error ? error.message : "生成失败", "info");
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] min-h-[560px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
      {/* 会话侧栏 */}
      <aside className={cn("flex shrink-0 flex-col border-r border-slate-200 bg-slate-50/60 transition-all", sidebarOpen ? "w-64" : "w-0 overflow-hidden")}>
        <div className="flex items-center justify-between gap-2 p-3">
          <button type="button" onClick={newConversation} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-700">
            <MessageSquarePlus className="h-4 w-4" /> 新建对话
          </button>
          <button type="button" onClick={() => setSidebarOpen(false)} aria-label="收起会话列表" className="rounded-lg p-2 text-ink-400 transition hover:bg-slate-200 hover:text-ink-700">
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-3">
          {conversations.length === 0 ? (
            <p className="px-3 py-8 text-center text-xs leading-5 text-ink-400">还没有历史对话<br />开始第一条吧</p>
          ) : conversations.map((conversation) => (
            <div key={conversation.id} className={cn("group flex items-center gap-1 rounded-lg px-2 py-2 transition", activeId === conversation.id ? "bg-brand-50 text-brand-700" : "text-ink-600 hover:bg-slate-100")}>
              <button type="button" onClick={() => loadConversation(conversation.id)} className="min-w-0 flex-1 text-left">
                <p className="truncate text-xs font-medium">{conversation.title}</p>
                <p className="mt-0.5 text-[10px] text-ink-400">{formatTime(conversation.updated_at)}</p>
              </button>
              <button type="button" onClick={(event) => removeConversation(conversation.id, event)} aria-label="删除会话" className="shrink-0 rounded p-1 text-ink-400 opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </aside>

      {/* 对话主区 */}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
          {!sidebarOpen ? (
            <button type="button" onClick={() => setSidebarOpen(true)} aria-label="展开会话列表" className="rounded-lg p-1.5 text-ink-500 transition hover:bg-slate-100">
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          ) : null}
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><Bot className="h-4 w-4" /></span>
          <div className="min-w-0 flex-1">
            <h1 className="text-sm font-bold text-ink-900">GEEKFORGE 创业助手</h1>
            <p className="text-[11px] text-ink-400">创业建议 · 竞品分析 · 商业计划 · 营销文案</p>
          </div>
          <span className="hidden items-center gap-1.5 text-xs text-ink-400 sm:inline-flex"><Sparkles className="h-3.5 w-3.5" /> 由服务端 AI 驱动</span>
        </header>

        {!isLoggedIn || !aiConfigured ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <Sparkles className="h-10 w-10 text-brand-300" />
            <h2 className="mt-4 text-lg font-bold text-ink-800">{!isLoggedIn ? "登录后开始对话" : "AI 服务待配置"}</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-ink-500">
              {!isLoggedIn
                ? "AI 助手需要登录后使用，对话历史会与你的账号绑定并严格隔离。"
                : "管理员尚未配置 AI 模型环境变量（AI_BASE_URL / AI_API_KEY），配置后即可使用。"}
            </p>
            {!isLoggedIn ? (
              <Link href="/login?next=/assistant" className="mt-5 inline-block rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">前往登录</Link>
            ) : null}
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
              {messages.length === 0 ? (
                <div className="mx-auto max-w-2xl py-8">
                  <div className="text-center">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><Sparkles className="h-7 w-7" /></span>
                    <h2 className="mt-4 text-xl font-bold text-ink-900">你好，创客 👋</h2>
                    <p className="mt-2 text-sm text-ink-500">我是你的创业搭档，关于 AI 创业的任何问题都可以问我。</p>
                  </div>
                  <div className="mt-8 grid gap-3 sm:grid-cols-2">
                    {QUICK_PROMPTS.map((item) => (
                      <button key={item.label} type="button" onClick={() => send(item.prompt)} disabled={streaming} className="rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-brand-300 hover:shadow-card disabled:opacity-50">
                        <span className="text-xl">{item.icon}</span>
                        <p className="mt-2 text-sm font-semibold text-ink-800">{item.label}</p>
                        <p className="mt-1 line-clamp-2 text-xs leading-5 text-ink-500">{item.prompt}</p>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mx-auto max-w-3xl space-y-6">
                  {messages.map((message) => (
                    <div key={message.id} className={cn("flex gap-3", message.role === "user" ? "flex-row-reverse" : "")}>
                      <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", message.role === "user" ? "bg-slate-200 text-ink-600" : "bg-brand-50 text-brand-600")}>
                        {message.role === "user" ? <UserRound className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                      </span>
                      <div className={cn("min-w-0 max-w-[85%] rounded-2xl px-4 py-3", message.role === "user" ? "bg-brand-600 text-white" : "border border-slate-200 bg-white")}>
                        {message.role === "assistant" ? (
                          <span data-ai-generated="true" className="mb-2 inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 text-[10px] font-medium text-violet-700"><Sparkles className="h-3 w-3" /> AI 生成</span>
                        ) : null}
                        {message.role === "user" ? (
                          <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>
                        ) : message.content ? (
                          <div className="text-sm leading-7 text-ink-700"><MarkdownContent content={message.content} /></div>
                        ) : (
                          <span className="inline-flex items-center gap-2 text-sm text-ink-400"><Loader2 className="h-4 w-4 animate-spin" /> 思考中…</span>
                        )}
                        <p className={cn("mt-2 text-[10px]", message.role === "user" ? "text-white/60" : "text-ink-400")}>
                          {formatTime(message.created_at)}{message.role === "assistant" ? " · 内容由 AI 生成，请核实" : ""}
                        </p>
                      </div>
                    </div>
                  ))}
                  <div ref={bottomRef} />
                </div>
              )}
            </div>

            <div className="border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void send(input);
                }}
                className="mx-auto flex max-w-3xl items-end gap-3"
              >
                <textarea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void send(input);
                    }
                  }}
                  rows={1}
                  maxLength={4000}
                  placeholder={loadingHistory ? "加载历史消息…" : "输入你的问题，Enter 发送，Shift+Enter 换行…"}
                  disabled={streaming || loadingHistory}
                  className="max-h-40 min-h-[44px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-ink-900 outline-none transition focus:border-brand-400 focus:bg-white disabled:opacity-60"
                />
                {streaming ? (
                  <button type="button" onClick={() => abortRef.current?.abort()} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-ink-500 transition hover:bg-slate-100" aria-label="停止生成">
                    <span className="h-3 w-3 rounded-sm bg-ink-500" />
                  </button>
                ) : (
                  <button type="submit" disabled={!input.trim()} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white transition hover:bg-brand-700 disabled:opacity-40" aria-label="发送">
                    <ArrowUp className="h-5 w-5" />
                  </button>
                )}
              </form>
              <p className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-ink-400">AI 生成内容仅供参考，重要决策请自行核实并咨询专业人士。</p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
