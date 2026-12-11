import { z } from "zod";

const title = z.string().trim().min(4, "标题至少 4 个字符").max(200, "标题最多 200 个字符");
const content = z.string().trim().min(10, "正文至少 10 个字符").max(50_000, "正文最多 50000 个字符");
const excerpt = z.string().trim().max(300, "摘要最多 300 个字符").nullable().optional();
const coverUrl = z.string().trim().url("封面地址必须为合法 URL").nullable().optional();
const categoryId = z.string().uuid("分类 ID 格式不正确").nullable().optional();
const tagIds = z.array(z.string().uuid("标签 ID 格式不正确")).max(5, "最多选择 5 个标签").optional();

export const createPostSchema = z.object({
  title,
  content,
  excerpt,
  cover_url: coverUrl,
  category_id: categoryId,
  tag_ids: tagIds,
});

export const updatePostSchema = z.object({
  title: title.optional(),
  content: content.optional(),
  excerpt,
  cover_url: coverUrl,
  category_id: categoryId,
  tag_ids: tagIds,
});

export const commentSchema = z.object({
  content: z.string().trim().min(1, "评论内容不能为空").max(2000, "评论最多 2000 个字符"),
  parent_id: z.string().uuid("父评论 ID 格式不正确").nullable().optional(),
});

export const postQuerySchema = z.object({
  q: z.string().trim().max(100, "搜索词最多 100 个字符").optional(),
  category: z.string().trim().max(60).optional(),
  tag: z.string().trim().max(60).optional(),
  sort: z.enum(["latest", "hot", "featured"]).optional(),
  page: z.coerce.number().int().min(1).max(10000).optional(),
  pageSize: z.coerce.number().int().min(1).max(50).optional(),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type CommentInput = z.infer<typeof commentSchema>;
export type PostQueryInput = z.infer<typeof postQuerySchema>;
