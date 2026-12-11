import { describe, it, expect } from "vitest";
import { cn, formatCount } from "@/lib/utils";

describe("formatCount", () => {
  it("原样返回小于 1000 的数字", () => {
    expect(formatCount(0)).toBe("0");
    expect(formatCount(999)).toBe("999");
  });

  it("千位使用 k 缩写", () => {
    expect(formatCount(1000)).toBe("1.0k");
    expect(formatCount(1500)).toBe("1.5k");
    expect(formatCount(9999)).toBe("10.0k");
  });

  it("万位使用万缩写", () => {
    expect(formatCount(10000)).toBe("1.0万");
    expect(formatCount(123456)).toBe("12.3万");
  });
});

describe("cn", () => {
  it("合并 class 并去除冲突的 tailwind 类", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
    expect(cn("text-sm font-bold", "text-lg")).toBe("font-bold text-lg");
  });

  it("忽略假值与条件类", () => {
    expect(cn("base", false && "hidden", undefined, null, "extra")).toBe("base extra");
  });
});
