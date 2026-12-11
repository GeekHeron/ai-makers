import { z } from "zod";

export const contentKindSchema = z.enum(["post", "tool", "product", "project", "service", "request"]);

export const reviewContentSchema = z.object({
  status: z.enum(["approved", "rejected", "suspended"]),
  reason: z.string().trim().max(500, "说明最多 500 个字符").optional(),
});

export const updateUserSchema = z.object({
  role: z.enum(["member", "verified", "moderator", "admin"]).optional(),
  is_banned: z.boolean().optional(),
  is_verified: z.boolean().optional(),
});

export const reportDecisionSchema = z.object({
  status: z.enum(["resolved", "rejected"]),
  note: z.string().trim().max(500, "处理说明最多 500 个字符").optional(),
});

export const adminQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.string().trim().max(30).optional(),
  page: z.coerce.number().int().min(1).max(10000).optional(),
  pageSize: z.coerce.number().int().min(1).max(50).optional(),
});

export type ReviewContentInput = z.infer<typeof reviewContentSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ReportDecisionInput = z.infer<typeof reportDecisionSchema>;
export type AdminQueryInput = z.infer<typeof adminQuerySchema>;
