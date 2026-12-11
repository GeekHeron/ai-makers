import { describe, it, expect } from "vitest";
import { filterDemoTools, filterDemoProducts, demoTools, demoProducts } from "@/lib/data/demo-catalog";
import {
  filterDemoProjects,
  filterDemoServices,
  filterDemoRequests,
  demoProjects,
  demoServices,
  demoRequests,
} from "@/lib/data/demo-market";

describe("示例工具与产品过滤", () => {
  it("示例数据非空且结构完整", () => {
    expect(demoTools.length).toBeGreaterThan(0);
    expect(demoProducts.length).toBeGreaterThan(0);
    expect(demoTools[0]).toHaveProperty("slug");
    expect(demoProducts[0]).toHaveProperty("vote_count");
  });

  it("关键词搜索不区分大小写", () => {
    const first = demoTools[0]!;
    const keyword = first.name.slice(0, 2).toLowerCase();
    const result = filterDemoTools({ q: keyword, pageSize: 50 });
    expect(result.items.some((item) => item.id === first.id)).toBe(true);
  });

  it("无匹配返回空页且 totalPages 至少为 1", () => {
    const result = filterDemoTools({ q: "绝对不存在的关键词xyz" });
    expect(result.items).toHaveLength(0);
    expect(result.total).toBe(0);
    expect(result.totalPages).toBeGreaterThanOrEqual(1);
  });

  it("分页切片正确", () => {
    const all = filterDemoProducts({ pageSize: 50 });
    const page2 = filterDemoProducts({ page: 2, pageSize: 2 });
    expect(page2.items).toEqual(all.items.slice(2, 4));
    expect(page2.page).toBe(2);
  });

  it("热门排序按收藏数降序", () => {
    const sorted = filterDemoTools({ sort: "popular", pageSize: 50 }).items;
    for (let i = 1; i < sorted.length; i += 1) {
      expect(sorted[i - 1]!.favorite_count).toBeGreaterThanOrEqual(sorted[i]!.favorite_count);
    }
  });
});

describe("示例项目与市场过滤", () => {
  it("示例数据按类型正确拆分", () => {
    expect(demoProjects.length).toBeGreaterThan(0);
    expect(demoServices.length).toBeGreaterThan(0);
    expect(demoRequests.length).toBeGreaterThan(0);
    expect(demoServices.every((item) => item.title.length > 0)).toBe(true);
  });

  it("项目阶段筛选", () => {
    const result = filterDemoProjects({ stage: "pilot", pageSize: 50 });
    expect(result.items.every((item) => item.stage === "pilot")).toBe(true);
  });

  it("项目关键词搜索命中标题", () => {
    const first = demoProjects[0]!;
    const result = filterDemoProjects({ q: first.title.slice(0, 4), pageSize: 50 });
    expect(result.items.some((item) => item.id === first.id)).toBe(true);
  });

  it("行业筛选", () => {
    const industry = demoProjects[0]!.industry;
    const result = filterDemoProjects({ industry, pageSize: 50 });
    expect(result.items.every((item) => item.industry === industry)).toBe(true);
  });

  it("服务与需求分类筛选", () => {
    const serviceCategory = demoServices[0]!.category;
    const requestCategory = demoRequests[0]!.category;
    expect(filterDemoServices({ category: serviceCategory, pageSize: 50 }).items.every((s) => s.category === serviceCategory)).toBe(true);
    expect(filterDemoRequests({ category: requestCategory, pageSize: 50 }).items.every((r) => r.category === requestCategory)).toBe(true);
  });

  it("无匹配返回空页", () => {
    expect(filterDemoServices({ q: "不存在xyz123" }).items).toHaveLength(0);
    expect(filterDemoRequests({ q: "不存在xyz123" }).items).toHaveLength(0);
  });
});
