import { z } from "zod";

/** 与数据库 reports 表 CHECK 约束保持一致。 */
export const REPORT_TARGET_TYPES = ["post", "comment", "tool", "product", "project", "service", "user"] as const;
export const REPORT_REASONS = ["spam", "abuse", "illegal", "copyright", "fraud", "other"] as const;

export const createReportSchema = z.object({
  target_type: z.enum(REPORT_TARGET_TYPES, { errorMap: () => ({ message: "举报对象类型无效" }) }),
  target_id: z.string().uuid("举报对象 ID 无效"),
  reason: z.enum(REPORT_REASONS, { errorMap: () => ({ message: "请选择举报原因" }) }),
  detail: z.string().trim().max(500, "补充说明最多 500 个字符").optional(),
});

export type CreateReportInput = z.infer<typeof createReportSchema>;

export const REPORT_REASON_LABELS: Record<(typeof REPORT_REASONS)[number], string> = {
  spam: "垃圾广告 / 营销骚扰",
  abuse: "人身攻击 / 恶意骚扰",
  illegal: "违法违规内容",
  copyright: "侵犯知识产权",
  fraud: "欺诈 / 虚假信息",
  other: "其他问题",
};
