/**
 * OpenAI 兼容协议模型客户端（仅服务端使用）。
 * API Key / Base URL / 模型名全部来自服务端环境变量，禁止下发到浏览器。
 */

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AiConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
  timeoutMs: number;
}

export interface StreamChatResult {
  /** 逐 token 文本片段流。 */
  stream: ReadableStream<Uint8Array>;
  /** 流消费完成后可读取的用量信息（可能为空，取决于上游是否返回 usage）。 */
  getUsage: () => { promptTokens: number; completionTokens: number };
}

export function isAiConfigured(): boolean {
  return Boolean(process.env.AI_API_KEY && process.env.AI_BASE_URL);
}

function getConfig(): AiConfig | null {
  const apiKey = process.env.AI_API_KEY;
  const baseUrl = process.env.AI_BASE_URL;
  if (!apiKey || !baseUrl) return null;
  return {
    baseUrl: baseUrl.replace(/\/+$/, ""),
    apiKey,
    model: process.env.AI_MODEL || "gpt-4o-mini",
    timeoutMs: Number(process.env.AI_TIMEOUT_MS) || 30_000,
  };
}

interface UpstreamUsage {
  prompt_tokens?: number;
  completion_tokens?: number;
}

/**
 * 调用上游 chat/completions 并返回一个 SSE 风格文本流（仅 data 载荷为 JSON 增量文本）。
 * 前端只需按 data: 行解析 delta.content 即可；结束时发送 [DONE]。
 */
export async function streamChat(messages: ChatMessage[], signal?: AbortSignal): Promise<StreamChatResult> {
  const config = getConfig();
  if (!config) throw new Error("AI 服务未配置，请检查服务端环境变量");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.timeoutMs);
  const forwardAbort = () => controller.abort();
  signal?.addEventListener("abort", forwardAbort, { once: true });

  let upstream: Response;
  try {
    upstream = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        stream: true,
        stream_options: { include_usage: true },
        temperature: 0.7,
        max_tokens: 2048,
      }),
      signal: controller.signal,
    });
  } catch (error) {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", forwardAbort);
    if (error instanceof Error && error.name === "AbortError") throw new Error("AI 请求超时，请稍后重试");
    throw new Error("无法连接 AI 服务，请稍后重试");
  }

  if (!upstream.ok || !upstream.body) {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", forwardAbort);
    const detail = await upstream.text().catch(() => "");
    console.error("[ai] upstream error", upstream.status, detail.slice(0, 500));
    throw new Error(upstream.status === 401 ? "AI 服务密钥无效" : `AI 服务返回错误（${upstream.status}）`);
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let usage: UpstreamUsage = {};

  const stream = new ReadableStream<Uint8Array>({
    async start(inner) {
      const reader = upstream.body!.getReader();
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          // OpenAI SSE: 每个事件以 \n\n 分隔，行格式为 "data: {...}"。
          let boundary: number;
          while ((boundary = buffer.indexOf("\n\n")) !== -1) {
            const rawEvent = buffer.slice(0, boundary);
            buffer = buffer.slice(boundary + 2);
            for (const line of rawEvent.split("\n")) {
              const trimmed = line.trim();
              if (!trimmed.startsWith("data:")) continue;
              const data = trimmed.slice(5).trim();
              if (data === "[DONE]") continue;
              try {
                const parsed = JSON.parse(data) as {
                  choices?: { delta?: { content?: string } }[];
                  usage?: UpstreamUsage;
                  error?: { message?: string };
                };
                if (parsed.error) throw new Error(parsed.error.message || "AI 服务返回错误");
                if (parsed.usage) usage = parsed.usage;
                const delta = parsed.choices?.[0]?.delta?.content;
                if (delta) {
                  inner.enqueue(encoder.encode(`data: ${JSON.stringify({ delta })}\n\n`));
                }
              } catch (parseError) {
                if (parseError instanceof Error && parseError.message.includes("AI 服务")) throw parseError;
                // 忽略上游非标准行，继续读取。
              }
            }
          }
        }
        inner.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
        inner.enqueue(encoder.encode("data: [DONE]\n\n"));
      } catch (error) {
        const message = error instanceof Error ? error.message : "生成失败";
        inner.enqueue(encoder.encode(`data: ${JSON.stringify({ error: message })}\n\n`));
      } finally {
        clearTimeout(timeout);
        signal?.removeEventListener("abort", forwardAbort);
        reader.releaseLock();
        inner.close();
      }
    },
    cancel() {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", forwardAbort);
      try {
        upstream.body?.cancel();
      } catch {
        // 忽略取消时的错误
      }
    },
  });

  return {
    stream,
    getUsage: () => ({
      promptTokens: usage.prompt_tokens ?? 0,
      completionTokens: usage.completion_tokens ?? 0,
    }),
  };
}
