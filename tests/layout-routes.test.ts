import { describe, it, expect } from "vitest";
import { shellTitle, usesThreeColumnShell } from "@/lib/layout-routes";

describe("三栏布局路由判定", () => {
  it("首页与浏览类页面使用三栏", () => {
    for (const path of [
      "/",
      "/community",
      "/tools",
      "/products",
      "/projects",
      "/market",
      "/requests",
      "/search",
      "/assistant",
      "/u/geekheron",
      "/community/123",
      "/tools/some-tool",
    ]) {
      expect(usesThreeColumnShell(path), path).toBe(true);
    }
  });

  it("编辑器、独立页与后台保留全宽布局", () => {
    for (const path of [
      "/community/create",
      "/community/123/edit",
      "/tools/submit",
      "/products/create",
      "/market/create",
      "/requests/create",
      "/login",
      "/register",
      "/checkout/123",
      "/dashboard",
      "/admin/users",
      "/terms",
      "/about",
    ]) {
      expect(usesThreeColumnShell(path), path).toBe(false);
    }
  });

  it("中栏标题按板块映射", () => {
    expect(shellTitle("/")).toBe("首页");
    expect(shellTitle("/community")).toBe("创业社区");
    expect(shellTitle("/market/123")).toBe("商业市场");
    expect(shellTitle("/dashboard")).toBe("GEEKFORGE");
  });
});
