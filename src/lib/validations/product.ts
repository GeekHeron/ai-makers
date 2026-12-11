import { z } from "zod";

const name = z.string().trim().min(2, "产品名称至少 2 个字符").max(80, "产品名称最多 80 个字符");
const description = z.string().trim().min(10, "产品简介至少 10 个字符").max(500, "产品简介最多 500 个字符");
const content = z.string().trim().max(50_000, "详细介绍最多 50000 个字符").nullable().optional();
const category = z.string().trim().min(1, "请选择产品分类").max(60);
const optionalUrl = z.string().trim().url("地址必须为合法 URL").max(500).nullable().optional();
const tags = z.array(z.string().trim().min(1).max(30)).max(8, "最多 8 个标签").optional();
const mediaUrls = z.array(optionalUrl).max(8, "最多 8 张截图").optional();
const bullets = z.array(z.string().trim().min(1).max(120)).max(10, "最多 10 条").optional();

export const createProductSchema = z.object({
  name,
  description,
  content,
  category,
  website_url: optionalUrl,
  logo_url: optionalUrl,
  cover_url: optionalUrl,
  video_url: optionalUrl,
  tags,
  screenshots: mediaUrls,
  features: bullets,
  use_cases: bullets,
});

export const updateProductSchema = z.object({
  name: name.optional(),
  description: description.optional(),
  content,
  category: category.optional(),
  website_url: optionalUrl,
  logo_url: optionalUrl,
  cover_url: optionalUrl,
  video_url: optionalUrl,
  tags,
  screenshots: mediaUrls,
  features: bullets,
  use_cases: bullets,
});

export const productUpdateSchema = z.object({
  version: z.string().trim().max(30, "版本号最多 30 个字符").nullable().optional(),
  title: z.string().trim().min(1, "请填写更新标题").max(80, "更新标题最多 80 个字符"),
  content: z.string().trim().min(1, "请填写更新内容").max(5000, "更新内容最多 5000 个字符"),
});

export const productCommentSchema = z.object({
  content: z.string().trim().min(1, "评论内容不能为空").max(2000, "评论最多 2000 个字符"),
  parent_id: z.string().uuid("父评论 ID 格式不正确").nullable().optional(),
});

export const productQuerySchema = z.object({
  q: z.string().trim().max(100, "搜索词最多 100 个字符").optional(),
  category: z.string().trim().max(60).optional(),
  sort: z.enum(["latest", "popular", "featured"]).optional(),
  page: z.coerce.number().int().min(1).max(10000).optional(),
  pageSize: z.coerce.number().int().min(1).max(50).optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductCommentInput = z.infer<typeof productCommentSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;
export type ProductQueryInput = z.infer<typeof productQuerySchema>;
