import { z } from "zod";

const title = z.string().trim().min(4, "标题至少 4 个字符").max(120, "标题最多 120 个字符");
const description = z.string().trim().min(10, "描述至少 10 个字符").max(5000, "描述最多 5000 个字符");
const category = z.string().trim().min(1, "请选择分类").max(60);
const priceInfo = z.string().trim().max(80).nullable().optional();
const priceCents = z.number().int().min(100, "在线支付价格至少 1 元").max(100000000, "在线支付价格不能超过 100 万元").nullable().optional();
const techRequirements = z.array(z.string().trim().min(1).max(60)).max(10, "技术要求最多 10 条").optional();
const projectDuration = z.string().trim().max(60, "项目周期最多 60 个字符").nullable().optional();

export const createServiceSchema = z.object({
  title,
  description,
  category,
  price_info: priceInfo,
  price_cents: priceCents,
});

export const updateServiceSchema = z.object({
  title: title.optional(),
  description: description.optional(),
  category: category.optional(),
  price_info: priceInfo,
  price_cents: priceCents,
});

export const createRequestSchema = z.object({
  title,
  description,
  category,
  budget: priceInfo,
  tech_requirements: techRequirements,
  project_duration: projectDuration,
});

export const updateRequestSchema = z.object({
  title: title.optional(),
  description: description.optional(),
  category: category.optional(),
  budget: priceInfo,
  tech_requirements: techRequirements,
  project_duration: projectDuration,
});

export const requestApplySchema = z.object({
  message: z.string().trim().min(5, "申请说明至少 5 个字符").max(2000, "申请说明最多 2000 个字符"),
});

export const matchingDecisionSchema = z.object({
  status: z.enum(["accepted", "rejected"]),
});

export const matchingProgressSchema = z.object({
  collaboration_status: z.enum(["open", "in_progress", "matched", "completed", "closed"]).optional(),
  completion_status: z.enum(["not_started", "in_progress", "completed"]).optional(),
});

export const marketQuerySchema = z.object({
  q: z.string().trim().max(100, "搜索词最多 100 个字符").optional(),
  category: z.string().trim().max(60).optional(),
  sort: z.enum(["latest", "popular"]).optional(),
  page: z.coerce.number().int().min(1).max(10000).optional(),
  pageSize: z.coerce.number().int().min(1).max(50).optional(),
});

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type UpdateRequestInput = z.infer<typeof updateRequestSchema>;
export type MarketQueryInput = z.infer<typeof marketQuerySchema>;
export type RequestApplyInput = z.infer<typeof requestApplySchema>;
export type MatchingDecisionInput = z.infer<typeof matchingDecisionSchema>;
export type MatchingProgressInput = z.infer<typeof matchingProgressSchema>;
