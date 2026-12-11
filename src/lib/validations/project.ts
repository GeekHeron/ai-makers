import { z } from "zod";

const title = z.string().trim().min(4, "项目标题至少 4 个字符").max(200, "项目标题最多 200 个字符");
const description = z.string().trim().min(10, "项目描述至少 10 个字符").max(5000, "项目描述最多 5000 个字符");
const industry = z.string().trim().min(1, "请选择所属行业").max(60);
const budget = z.string().trim().max(80).nullable().optional();
const cooperationType = z.string().trim().max(80).nullable().optional();
const stage = z.enum(["idea", "prototype", "pilot", "growth"]);
const roles = z.array(z.string().trim().min(1).max(30)).max(12, "合作角色最多 12 个").optional();
const techRequirements = z.array(z.string().trim().min(1).max(60)).max(10, "技术要求最多 10 条").optional();

export const createProjectSchema = z.object({
  title,
  description,
  stage,
  industry,
  budget,
  cooperation_type: cooperationType,
  roles,
  tech_requirements: techRequirements,
});

export const updateProjectSchema = z.object({
  title: title.optional(),
  description: description.optional(),
  stage: stage.optional(),
  industry: industry.optional(),
  budget,
  cooperation_type: cooperationType,
  roles,
  tech_requirements: techRequirements,
});

export const projectApplicationSchema = z.object({
  message: z.string().trim().min(5, "申请说明至少 5 个字符").max(2000, "申请说明最多 2000 个字符"),
});

export const applicationDecisionSchema = z.object({
  status: z.enum(["accepted", "rejected"]),
});

export const projectQuerySchema = z.object({
  q: z.string().trim().max(100, "搜索词最多 100 个字符").optional(),
  stage: stage.optional(),
  industry: z.string().trim().max(60).optional(),
  sort: z.enum(["latest", "popular"]).optional(),
  page: z.coerce.number().int().min(1).max(10000).optional(),
  pageSize: z.coerce.number().int().min(1).max(50).optional(),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ProjectApplicationInput = z.infer<typeof projectApplicationSchema>;
export type ApplicationDecisionInput = z.infer<typeof applicationDecisionSchema>;
export type ProjectQueryInput = z.infer<typeof projectQuerySchema>;
