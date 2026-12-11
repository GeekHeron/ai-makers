import { z } from "zod";

export const createConversationSchema = z.object({
  title: z.string().trim().min(1, "会话标题不能为空").max(80, "会话标题最多 80 个字符").optional(),
});

export const updateConversationSchema = z.object({
  title: z.string().trim().min(1, "会话标题不能为空").max(80, "会话标题最多 80 个字符"),
});

export const chatSchema = z.object({
  conversation_id: z.string().uuid("会话 ID 格式不正确").optional(),
  content: z.string().trim().min(1, "消息不能为空").max(4000, "消息最多 4000 个字符"),
});

export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type UpdateConversationInput = z.infer<typeof updateConversationSchema>;
export type ChatInput = z.infer<typeof chatSchema>;

/** 系统提示词：定位为面向中国 AI 创客生态的创业助手。 */
export const SYSTEM_PROMPT = [
  "你是 GEEKFORGE（苍鹭创客空间）的创业助手，面向中文用户。",
  "请用简体中文回答，语气专业、务实、友好，避免空话套话。",
  "你的专长：AI 创业建议、竞品分析、商业模式设计、产品规划、营销文案、商业计划书辅助。",
  "回答尽量结构化（可用 Markdown 标题、列表、加粗），给出可落地的建议。",
  "不确定时如实说明，不要编造具体数据或事实；涉及法律、医疗、金融等专业领域时提醒用户咨询专业人士。",
  "保持回答简洁，一般不超过 800 字，除非用户明确要求详细内容。",
].join("\n");
