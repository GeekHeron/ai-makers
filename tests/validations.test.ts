import { describe, it, expect } from "vitest";
import { createProductSchema, productQuerySchema, productCommentSchema } from "@/lib/validations/product";
import { createProjectSchema, projectApplicationSchema, applicationDecisionSchema, projectQuerySchema } from "@/lib/validations/project";
import { createServiceSchema, createRequestSchema, marketQuerySchema } from "@/lib/validations/market";
import { chatSchema, createConversationSchema, SYSTEM_PROMPT } from "@/lib/validations/ai";
import { reviewContentSchema, updateUserSchema, reportDecisionSchema, contentKindSchema } from "@/lib/validations/admin";
import { cn } from "@/lib/utils";

const validProduct = {
  name: "测试产品",
  description: "这是一个用于测试的产品简介，长度足够。",
  category: "AI 工具",
};

describe("product 校验", () => {
  it("接受合法产品数据", () => {
    expect(createProductSchema.safeParse(validProduct).success).toBe(true);
  });

  it("拒绝过短的名称与简介", () => {
    expect(createProductSchema.safeParse({ ...validProduct, name: "x" }).success).toBe(false);
    expect(createProductSchema.safeParse({ ...validProduct, description: "太短" }).success).toBe(false);
  });

  it("拒绝非法 URL", () => {
    const result = createProductSchema.safeParse({ ...validProduct, website_url: "not-a-url" });
    expect(result.success).toBe(false);
  });

  it("查询参数强制转为数字并拒绝越界", () => {
    expect(productQuerySchema.parse({ page: "2", pageSize: "20" })).toMatchObject({ page: 2, pageSize: 20 });
    expect(productQuerySchema.safeParse({ page: "0" }).success).toBe(false);
    expect(productQuerySchema.safeParse({ pageSize: "999" }).success).toBe(false);
  });

  it("评论 parent_id 必须是 UUID", () => {
    expect(productCommentSchema.safeParse({ content: "好的" }).success).toBe(true);
    expect(productCommentSchema.safeParse({ content: "好的", parent_id: "abc" }).success).toBe(false);
  });
});

describe("project 校验", () => {
  const valid = {
    title: "一个测试创业项目",
    description: "这是一个用于测试的项目描述，内容足够长。",
    stage: "idea" as const,
    industry: "企业服务",
  };

  it("接受合法项目并规范化 roles", () => {
    const result = createProjectSchema.safeParse({ ...valid, roles: ["AI 工程师", "产品经理"] });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.roles).toEqual(["AI 工程师", "产品经理"]);
  });

  it("拒绝非法阶段", () => {
    expect(createProjectSchema.safeParse({ ...valid, stage: "unknown" }).success).toBe(false);
  });

  it("申请说明至少 5 字", () => {
    expect(projectApplicationSchema.safeParse({ message: "你好" }).success).toBe(false);
    expect(projectApplicationSchema.safeParse({ message: "我可以帮忙做后端" }).success).toBe(true);
  });

  it("处理结果只接受 accepted/rejected", () => {
    expect(applicationDecisionSchema.safeParse({ status: "accepted" }).success).toBe(true);
    expect(applicationDecisionSchema.safeParse({ status: "pending" }).success).toBe(false);
  });

  it("阶段筛选枚举校验", () => {
    expect(projectQuerySchema.safeParse({ stage: "pilot" }).success).toBe(true);
    expect(projectQuerySchema.safeParse({ stage: "done" }).success).toBe(false);
  });
});

describe("market 校验", () => {
  const valid = { title: "测试服务标题", description: "这是一个足够长的服务描述内容。", category: "AI 咨询" };

  it("服务与需求均可合法创建", () => {
    expect(createServiceSchema.safeParse({ ...valid, price_info: "¥1000" }).success).toBe(true);
    expect(createRequestSchema.safeParse({ ...valid, budget: "¥5000" }).success).toBe(true);
  });

  it("分类必填", () => {
    expect(createServiceSchema.safeParse({ ...valid, category: "" }).success).toBe(false);
  });

  it("市场查询 sort 枚举", () => {
    expect(marketQuerySchema.safeParse({ sort: "latest" }).success).toBe(true);
    expect(marketQuerySchema.safeParse({ sort: "rating" }).success).toBe(false);
  });
});

describe("ai 校验", () => {
  it("聊天内容 1-4000 字", () => {
    expect(chatSchema.safeParse({ content: "你好" }).success).toBe(true);
    expect(chatSchema.safeParse({ content: "" }).success).toBe(false);
    expect(chatSchema.safeParse({ content: "a".repeat(4001) }).success).toBe(false);
  });

  it("会话 ID 必须是 UUID", () => {
    expect(chatSchema.safeParse({ content: "hi", conversation_id: "not-uuid" }).success).toBe(false);
  });

  it("标题可选且限长", () => {
    expect(createConversationSchema.safeParse({}).success).toBe(true);
    expect(createConversationSchema.safeParse({ title: "a".repeat(81) }).success).toBe(false);
  });

  it("系统提示词包含中文创业助手定位", () => {
    expect(SYSTEM_PROMPT).toContain("简体中文");
    expect(SYSTEM_PROMPT).toContain("GEEKFORGE");
  });
});

describe("admin 校验", () => {
  it("内容类型枚举覆盖六类", () => {
    for (const kind of ["post", "tool", "product", "project", "service", "request"]) {
      expect(contentKindSchema.safeParse(kind).success).toBe(true);
    }
    expect(contentKindSchema.safeParse("user").success).toBe(false);
  });

  it("审核状态只接受三种", () => {
    expect(reviewContentSchema.safeParse({ status: "approved" }).success).toBe(true);
    expect(reviewContentSchema.safeParse({ status: "pending" }).success).toBe(false);
  });

  it("用户变更至少提供一个字段在 schema 层允许空对象（路由层拦截）", () => {
    expect(updateUserSchema.safeParse({}).success).toBe(true);
    expect(updateUserSchema.safeParse({ role: "admin", is_banned: false }).success).toBe(true);
    expect(updateUserSchema.safeParse({ role: "superuser" }).success).toBe(false);
  });

  it("举报处理只接受 resolved/rejected", () => {
    expect(reportDecisionSchema.safeParse({ status: "resolved" }).success).toBe(true);
    expect(reportDecisionSchema.safeParse({ status: "pending" }).success).toBe(false);
  });
});

// 保证 cn 被引用，避免 tree-shaking 误判（此文件主用于 schema 校验，cn 已在 utils.test.ts 覆盖）。
void cn;
