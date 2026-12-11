import type { NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { apiError, ERROR_CODES } from "@/lib/api/response";
import { clientIdentifier, rateLimit } from "@/lib/api/rate-limit";
import { readJson, serviceUnavailableError, unauthenticatedError } from "@/lib/api/guards";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { isAiConfigured, streamChat, type ChatMessage } from "@/lib/ai/client";
import { checkInputSafety, checkOutputSafety, safetyMessage, type SafetyResult } from "@/lib/ai/safety";
import { chatSchema, SYSTEM_PROMPT } from "@/lib/validations/ai";
import {
  createConversation,
  getConversation,
  insertMessage,
  listMessages,
  writeUsageLog,
} from "@/lib/data/ai";
import { writeAuditLog } from "@/lib/data/audit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const UUID_RE = /^[0-9a-f-]{36}$/i;
const HISTORY_LIMIT = 20;
const MAX_CONTEXT_CHARS = 12_000;

export async function POST(request: NextRequest) {
  // 配置状态明确区分：Supabase 与 AI 模型缺一不可。
  if (!isSupabaseConfigured()) return serviceUnavailableError();
  if (!isAiConfigured()) {
    return apiError("AI_NOT_CONFIGURED", "尚未配置 AI 模型环境变量（AI_BASE_URL / AI_API_KEY），该功能暂不可用", 503);
  }

  const session = await getCurrentSession();
  if (!session) return unauthenticatedError();

  const limit = rateLimit(`ai-chat:${session.user.id}`, 20, 60_000);
  if (!limit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `提问过于频繁，请 ${limit.retryAfter} 秒后重试`, 429);
  }
  const ipLimit = rateLimit(`ai-chat-ip:${clientIdentifier(request)}`, 60, 60_000);
  if (!ipLimit.allowed) {
    return apiError(ERROR_CODES.RATE_LIMITED, `请求过于频繁，请 ${ipLimit.retryAfter} 秒后重试`, 429);
  }

  try {
    const payload = await readJson(request);
    const parsed = chatSchema.safeParse(payload);
    if (!parsed.success) {
      return apiError(ERROR_CODES.VALIDATION_ERROR, parsed.error.issues[0]?.message ?? "参数校验失败", 400);
    }

    const supabase = await getSupabaseServerClient();
    if (!supabase) return serviceUnavailableError();

    const userId = session.user.id;
    const { content } = parsed.data;

    // 输入内容安全过滤：命中违法违规/越权注入时拒绝，不进入模型、不落库。
    const inputCheck = checkInputSafety(content);
    if (!inputCheck.safe) {
      await writeAuditLog({
        actorId: userId,
        action: "ai.safety.blocked",
        targetType: "ai_input",
        detail: { stage: "input", category: inputCheck.category },
      });
      return apiError("CONTENT_UNSAFE", safetyMessage(inputCheck), 400);
    }

    // 确定会话：校验归属，不存在则新建（标题取首条消息前 30 字）。
    let conversationId = parsed.data.conversation_id;
    let createdConversation = false;
    let title = "新对话";
    if (conversationId) {
      if (!UUID_RE.test(conversationId)) {
        return apiError(ERROR_CODES.VALIDATION_ERROR, "会话 ID 无效", 400);
      }
      const conversation = await getConversation(supabase, conversationId, userId);
      if (!conversation) return apiError(ERROR_CODES.NOT_FOUND, "会话不存在或无权访问", 404);
      title = conversation.title;
    } else {
      title = content.length > 30 ? `${content.slice(0, 30)}…` : content;
      const conversation = await createConversation(supabase, userId, title);
      conversationId = conversation.id;
      createdConversation = true;
    }

    // 先持久化用户消息，保证即使生成失败历史也完整。
    const userMessage = await insertMessage(supabase, {
      conversationId,
      role: "user",
      content,
    });

    // 构造上下文：先排除刚写入的用户消息，再从旧到新按字符预算裁剪，最后显式追加用户最新消息。
    const history = await listMessages(supabase, conversationId);
    const prior = history.filter((message) => message.id !== userMessage.id).slice(-HISTORY_LIMIT);
    const contextMessages: ChatMessage[] = [{ role: "system", content: SYSTEM_PROMPT }];
    const selected: ChatMessage[] = [];
    let usedChars = 0;
    for (const message of prior) {
      selected.push({ role: message.role, content: message.content });
      usedChars += message.content.length;
      while (usedChars > MAX_CONTEXT_CHARS && selected.length > 0) {
        usedChars -= selected[0]!.content.length;
        selected.shift();
      }
    }
    contextMessages.push(...selected);
    contextMessages.push({ role: "user", content });

    const { stream: upstreamStream, getUsage } = await streamChat(contextMessages, request.signal);

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    let assistantContent = "";
    let streamError: string | null = null;
    let blockedBySafety: SafetyResult | null = null;

    // 输出安全过滤：先缓冲一个滑动窗口，检测通过后才是"已放行"文本；
    // 命中的违规内容不会流向浏览器。窗口保留尾部重叠，避免关键词被增量切分绕过。
    const SAFETY_WINDOW = 120;
    const SAFETY_OVERLAP = 40;
    let pendingRaw = "";
    let releasedText = "";

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const reader = upstreamStream.getReader();
        let buffer = "";

        const releaseUpTo = (keep: number) => {
          const cut = Math.max(0, pendingRaw.length - keep);
          const ready = pendingRaw.slice(0, cut);
          pendingRaw = pendingRaw.slice(cut);
          if (ready) {
            releasedText += ready;
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta: ready })}\n\n`));
          }
        };

        const checkPending = () => {
          const checkText = releasedText.slice(-SAFETY_OVERLAP) + pendingRaw;
          const result = checkOutputSafety(checkText);
          if (!result.safe) {
            blockedBySafety = result;
            throw new Error("__SAFETY_BLOCKED__");
          }
        };

        try {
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
                type StreamEvent = { delta?: string; done?: boolean; error?: string };
                let event: StreamEvent | null = null;
                try {
                  event = JSON.parse(data) as StreamEvent;
                } catch {
                  // 忽略不可解析的上游行
                  continue;
                }
                if (event?.error) {
                  streamError = event.error;
                  continue;
                }
                if (event?.delta) {
                  pendingRaw += event.delta;
                  if (pendingRaw.length >= SAFETY_WINDOW) {
                    checkPending();
                    releaseUpTo(SAFETY_OVERLAP);
                  }
                }
                if (event?.done) {
                  // 流末尾：放行剩余缓冲（已检查），再发 done。
                  checkPending();
                  releaseUpTo(0);
                  controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
                }
              }
            }
          }

          if (streamError) throw new Error(streamError);
          // 上游正常结束但没发 done 事件时，兜底放行并检查剩余内容。
          checkPending();
          releaseUpTo(0);
          assistantContent = releasedText;

          // 生成成功：持久化助手回复与用量、发送 meta。
          const usage = getUsage();
          let assistantMessageId = "";
          if (assistantContent.trim()) {
            const assistantMessage = await insertMessage(supabase, {
              conversationId,
              role: "assistant",
              content: assistantContent,
              tokensUsed: usage.completionTokens,
            });
            assistantMessageId = assistantMessage.id;
          }
          await writeUsageLog({
            userId,
            conversationId,
            promptTokens: usage.promptTokens,
            completionTokens: usage.completionTokens,
            success: true,
          });
          // 隐式标识：结构化元数据标注内容为 AI 生成，含供应商、模型、内容编号，便于传播链路溯源。
          const aiLabel = {
            ai_generated: true,
            label: "AI 生成",
            provider: process.env.NEXT_PUBLIC_AI_PROVIDER_NAME || "configured-provider",
            model: process.env.AI_MODEL || "configured-model",
            content_id: assistantMessageId || null,
          };
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({
            meta: {
              conversationId,
              userMessageId: userMessage.id,
              assistantMessageId,
              title,
              createdConversation,
              aiLabel,
            },
          })}\n\n`));
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        } catch (error) {
          // 输出安全拦截：丢弃未放行的违规缓冲，仅保留此前已放行的安全文本。
          if (blockedBySafety) {
            assistantContent = releasedText;
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta: "\n\n" + safetyMessage(blockedBySafety) })}\n\n`));
            await writeAuditLog({
              actorId: userId,
              action: "ai.safety.blocked",
              targetType: "ai_output",
              targetId: conversationId,
              detail: { stage: "output", category: blockedBySafety.category },
            });
          }
          const message = blockedBySafety ? "内容安全拦截" : error instanceof Error ? error.message : "生成失败";
          await writeUsageLog({
            userId,
            conversationId,
            promptTokens: 0,
            completionTokens: 0,
            success: false,
            errorMessage: message,
          });
          // 若已有安全文本，仍作为助手回复保存，避免对话历史缺失；违规缓冲不落库。
          let assistantMessageId = "";
          if (assistantContent.trim()) {
            try {
              const saved = await insertMessage(supabase, {
                conversationId,
                role: "assistant",
                content: assistantContent,
                tokensUsed: 0,
              });
              assistantMessageId = saved.id;
            } catch {
              // 保存失败不影响错误提示
            }
          }
          if (!blockedBySafety) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: message })}\n\n`));
          }
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({
            meta: {
              conversationId,
              userMessageId: userMessage.id,
              assistantMessageId,
              title,
              createdConversation,
              aiLabel: { ai_generated: true, label: "AI 生成", content_id: assistantMessageId || null },
            },
          })}\n\n`));
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        } finally {
          reader.releaseLock();
          controller.close();
        }
      },
      cancel() {
        try {
          upstreamStream.cancel();
        } catch {
          // 忽略
        }
      },
    });

    // 审计在流启动前写一次（不阻塞流）。
    void writeAuditLog({
      actorId: userId,
      action: "ai.chat",
      targetType: "ai_conversation",
      targetId: conversationId,
      detail: { createdConversation },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    return apiError(ERROR_CODES.INTERNAL_ERROR, error instanceof Error ? error.message : "请求失败", 500);
  }
}
