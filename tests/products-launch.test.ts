import { describe, it, expect } from "vitest";
import { createProductSchema, productUpdateSchema, updateProductSchema } from "@/lib/validations/product";
import { demoProducts } from "@/lib/data/demo-catalog";

const base = {
  name: "示例产品",
  description: "这是一个用于测试发布表单的真实描述。",
  category: "AI 工具",
};

describe("产品发布升级字段", () => {
  it("接受截图、核心功能与使用场景", () => {
    const parsed = createProductSchema.parse({
      ...base,
      screenshots: ["https://example.com/a.png", "https://example.com/b.png"],
      features: ["语音转写", "多语翻译"],
      use_cases: ["会议纪要"],
    });
    expect(parsed.screenshots).toHaveLength(2);
    expect(parsed.features).toEqual(["语音转写", "多语翻译"]);
    expect(parsed.use_cases).toEqual(["会议纪要"]);
    expect(updateProductSchema.parse({ screenshots: [] }).screenshots).toEqual([]);
  });

  it("拒绝非法截图地址与超量数据", () => {
    expect(createProductSchema.safeParse({ ...base, screenshots: ["not-a-url"] }).success).toBe(false);
    expect(createProductSchema.safeParse({ ...base, features: Array(11).fill("功能") }).success).toBe(false);
  });

  it("更新日志需要有标题和内容", () => {
    expect(productUpdateSchema.safeParse({ title: "v1.1", content: "" }).success).toBe(false);
    expect(productUpdateSchema.parse({ version: "v1.1", title: "新增导出", content: "支持 Markdown 导出" }).version).toBe("v1.1");
  });

  it("示例产品不虚构截图与结构化亮点", () => {
    for (const product of demoProducts) {
      expect(product.screenshots ?? []).toHaveLength(0);
      expect(product.features ?? []).toHaveLength(0);
      expect(product.use_cases ?? []).toHaveLength(0);
      expect(product.favorite_count ?? 0).toBe(0);
    }
  });
});
