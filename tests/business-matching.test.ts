import { describe, it, expect } from "vitest";
import { createProjectSchema } from "@/lib/validations/project";
import { createRequestSchema, matchingProgressSchema, requestApplySchema } from "@/lib/validations/market";
import { projectColumns, requestColumns } from "@/lib/data/matching";

describe("商业撮合字段校验", () => {
  it("项目与需求接受技术要求、周期字段", () => {
    const project = createProjectSchema.parse({
      title: "AI 客服商业化项目",
      description: "寻找后端与模型工程师共同验证商业模式。",
      stage: "prototype",
      industry: "企业服务",
      tech_requirements: ["熟悉 RAG", "Node.js"],
    });
    expect(project.tech_requirements).toEqual(["熟悉 RAG", "Node.js"]);

    const request = createRequestSchema.parse({
      title: "企业级知识库搭建需求",
      description: "希望搭建可私有化部署的知识库系统。",
      category: "AI 智能体开发",
      budget: "¥50,000",
      tech_requirements: ["私有化部署"],
      project_duration: "2 个月",
    });
    expect(request.project_duration).toBe("2 个月");
  });

  it("申请与进度状态有严格枚举", () => {
    expect(requestApplySchema.safeParse({ message: "短" }).success).toBe(false);
    expect(matchingProgressSchema.safeParse({ completion_status: "done" }).success).toBe(false);
    expect(matchingProgressSchema.parse({ collaboration_status: "matched" }).collaboration_status).toBe("matched");
  });

  it("公开查询列中不含任何联系方式字段", () => {
    for (const columns of [projectColumns(true), requestColumns(true), projectColumns(false), requestColumns(false)]) {
      expect(columns).not.toMatch(/email|phone|wechat|contact/i);
    }
  });
});
