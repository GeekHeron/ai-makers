import { describe, it, expect } from "vitest";
import { apiSuccess, apiError, ERROR_CODES } from "@/lib/api/response";
import { rateLimit, clientIdentifier } from "@/lib/api/rate-limit";

describe("统一 API 响应", () => {
  it("成功响应包含 success/data/message", async () => {
    const response = apiSuccess({ id: "1" }, "获取成功");
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toEqual({ success: true, data: { id: "1" }, message: "获取成功" });
  });

  it("成功响应支持自定义状态码", async () => {
    const response = apiSuccess({ id: "1" }, "已创建", 201);
    expect(response.status).toBe(201);
  });

  it("失败响应包含统一 error 结构", async () => {
    const response = apiError(ERROR_CODES.UNAUTHORIZED, "请先登录", 401);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      success: false,
      error: { code: "UNAUTHORIZED", message: "请先登录" },
    });
  });

  it("错误码常量齐全", () => {
    expect(Object.keys(ERROR_CODES)).toEqual(
      expect.arrayContaining(["UNAUTHORIZED", "FORBIDDEN", "VALIDATION_ERROR", "NOT_FOUND", "RATE_LIMITED", "INTERNAL_ERROR"]),
    );
  });
});

describe("限流器", () => {
  it("未超限持续放行", () => {
    const key = `test-allow-${Date.now()}`;
    expect(rateLimit(key, 3, 60_000).allowed).toBe(true);
    expect(rateLimit(key, 3, 60_000).allowed).toBe(true);
    expect(rateLimit(key, 3, 60_000).allowed).toBe(true);
  });

  it("超过阈值后拒绝并返回重试秒数", () => {
    const key = `test-deny-${Date.now()}`;
    for (let i = 0; i < 2; i += 1) rateLimit(key, 2, 60_000);
    const blocked = rateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfter).toBeGreaterThan(0);
  });

  it("不同 key 相互独立", () => {
    const suffix = Date.now();
    expect(rateLimit(`a-${suffix}`, 1, 60_000).allowed).toBe(true);
    expect(rateLimit(`b-${suffix}`, 1, 60_000).allowed).toBe(true);
  });
});

describe("客户端标识", () => {
  it("优先使用 x-forwarded-for 首段", () => {
    const request = new Request("http://localhost", {
      headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" },
    });
    expect(clientIdentifier(request)).toBe("1.2.3.4");
  });

  it("回退到 x-real-ip 或 unknown", () => {
    expect(clientIdentifier(new Request("http://localhost", { headers: { "x-real-ip": "9.9.9.9" } }))).toBe("9.9.9.9");
    expect(clientIdentifier(new Request("http://localhost"))).toBe("unknown");
  });
});
