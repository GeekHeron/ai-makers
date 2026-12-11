import { z } from "zod";

export const profileUpdateSchema = z.object({
  display_name: z.string().trim().min(2, "昵称至少 2 个字符").max(30, "昵称最多 30 个字符").optional(),
  username: z
    .string()
    .trim()
    .min(3, "用户名至少 3 个字符")
    .max(30, "用户名最多 30 个字符")
    .regex(/^[a-zA-Z0-9_]+$/, "用户名只能包含字母、数字和下划线")
    .optional(),
  bio: z.string().trim().max(300, "简介最多 300 个字符").nullable().optional(),
  avatar_url: z.string().trim().url("头像地址必须为合法 URL").nullable().optional(),
  skills: z.array(z.string().trim().min(1).max(30)).max(12, "技能标签最多 12 个").optional(),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

export const applicationSchema = z.object({
  message: z.string().trim().min(5, "申请说明至少 5 个字符").max(2000, "申请说明最多 2000 个字符"),
});
