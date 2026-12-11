import { describe, it, expect } from "vitest";
import { profileUpdateSchema } from "@/lib/validations/user";
import { shellTitle, usesThreeColumnShell } from "@/lib/layout-routes";

describe("用户体系", () => {
  it("个人资料支持技能标签且限制数量", () => {
    const parsed = profileUpdateSchema.parse({ skills: ["AI 智能体", "Node.js"] });
    expect(parsed.skills).toEqual(["AI 智能体", "Node.js"]);
    expect(profileUpdateSchema.safeParse({ skills: Array(13).fill("技能") }).success).toBe(false);
  });

  it("优秀创作者页使用三栏布局", () => {
    expect(usesThreeColumnShell("/creators")).toBe(true);
    expect(shellTitle("/creators")).toBe("优秀创作者");
  });
});
