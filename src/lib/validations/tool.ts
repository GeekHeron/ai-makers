import { z } from "zod";

const name = z.string().trim().min(2, "工具名称至少 2 个字符").max(80, "工具名称最多 80 个字符");
const description = z.string().trim().min(10, "工具介绍至少 10 个字符").max(1000, "工具介绍最多 1000 个字符");
const websiteUrl = z.string().trim().url("官网地址必须为合法 URL").max(500);
const logoUrl = z.string().trim().url("Logo 地址必须为合法 URL").max(500).nullable().optional();
const categoryId = z.string().uuid("分类 ID 格式不正确").nullable().optional();
const pricingType = z.enum(["free", "freemium", "paid"]);

export const createToolSchema = z.object({
  name,
  description,
  website_url: websiteUrl,
  logo_url: logoUrl,
  category_id: categoryId,
  pricing_type: pricingType,
  price_info: z.string().trim().max(200, "价格说明最多 200 个字符").nullable().optional(),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1, "评分最低 1 分").max(5, "评分最高 5 分"),
  content: z.string().trim().min(2, "评价至少 2 个字符").max(1000, "评价最多 1000 个字符"),
});

export const toolQuerySchema = z.object({
  q: z.string().trim().max(100, "搜索词最多 100 个字符").optional(),
  category: z.string().trim().max(60).optional(),
  tag: z.string().trim().max(40).optional(),
  editor_pick: z.enum(["true", "false"]).optional().transform((value) => value === "true"),
  pricing: pricingType.optional(),
  sort: z.enum(["latest", "popular", "rating", "editor"]).optional(),
  page: z.coerce.number().int().min(1).max(10000).optional(),
  pageSize: z.coerce.number().int().min(1).max(50).optional(),
});

export type CreateToolInput = z.infer<typeof createToolSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
export type ToolQueryInput = z.infer<typeof toolQuerySchema>;
