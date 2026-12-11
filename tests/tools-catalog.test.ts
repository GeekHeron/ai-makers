import { describe, it, expect } from "vitest";
import { toolQuerySchema } from "@/lib/validations/tool";
import { filterDemoTools } from "@/lib/data/demo-catalog";

describe("工具导航新参数", () => {
  it("接受标签、编辑精选与编辑推荐排序参数", () => {
    const parsed = toolQuerySchema.parse({
      q: "写作",
      tag: "文案",
      editor_pick: "true",
      sort: "editor",
      pricing: "free",
    });
    expect(parsed.tag).toBe("文案");
    expect(parsed.editor_pick).toBe(true);
    expect(parsed.sort).toBe("editor");
    expect(toolQuerySchema.parse({ editor_pick: "false" }).editor_pick).toBe(false);
  });

  it("示例数据没有虚构标签与编辑精选", () => {
    expect(filterDemoTools({ tag: "不存在的标签" }).total).toBe(0);
    expect(filterDemoTools({ editor_pick: true }).total).toBe(0);
  });
});
