import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MarkdownContent } from "@/components/community/markdown-content";

function render(markdown: string): string {
  return renderToStaticMarkup(createElement(MarkdownContent, { content: markdown }));
}

describe("MarkdownContent 公式渲染", () => {
  it("行内公式包含括号时仍交给 KaTeX 渲染", () => {
    const html = render("- \\(h_i(t)\\)：单元内部状态；\n- \\(\\mathcal{N}_i(t)\\) 表示邻居集合");
    expect(html).toContain('class="katex"');
    expect(html).not.toContain("\\(");
    expect(html).not.toContain("\\)");
    expect(html).toContain("单元内部状态");
  });

  it("同一段落多个行内公式不会互相吞并", () => {
    const html = render("其中 \\(y_i(t)\\) 为实际观测，\\(\\hat{y}_i(t)\\) 为局部模块预测。");
    expect((html.match(/class="katex"/g) ?? []).length).toBe(2);
    expect(html).toContain("为实际观测");
    expect(html).toContain("为局部模块预测");
  });

  it("独立成行的展示公式保持块级渲染", () => {
    const html = render("\\[ ROI = \\frac{628800 - 612000}{612000} \\times 100\\% \\]");
    expect(html).toContain('class="katex-display"');
    expect(html).not.toContain("\\[");
  });
});
