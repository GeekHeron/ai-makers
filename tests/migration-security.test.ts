import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const migrationPath = path.join(
  process.cwd(),
  "supabase/migrations/0003_harden_functions_and_moderation.sql"
);
const migration = readFileSync(migrationPath, "utf8");

// 所有不应暴露给 PostgREST /rpc 的内部 SECURITY DEFINER 函数。
const protectedFunctions = [
  "adjust_post_like_count",
  "adjust_post_comment_count",
  "adjust_bookmark_count",
  "adjust_product_vote_count",
  "adjust_product_comment_count",
  "adjust_tool_favorite_count",
  "adjust_applicant_count",
  "refresh_tool_rating",
  "trg_post_vote_after_insert",
  "trg_post_vote_after_delete",
  "trg_comment_after_insert",
  "trg_comment_after_delete",
  "trg_bookmark_after_insert",
  "trg_bookmark_after_delete",
  "trg_product_vote_after_insert",
  "trg_product_vote_after_delete",
  "trg_product_comment_ai",
  "trg_product_comment_ad",
  "trg_tool_fav_after_insert",
  "trg_tool_fav_after_delete",
  "trg_review_after_change",
  "trg_application_after_insert",
  "trg_application_after_delete",
  "handle_new_user",
  "enforce_profile_privileges",
  "enforce_moderation_status",
  "guard_comment_target",
];

describe("migration 0003 安全加固", () => {
  it("撤销所有内部函数的客户端 EXECUTE 权限", () => {
    for (const name of protectedFunctions) {
      const pattern = new RegExp(
        `REVOKE ALL ON FUNCTION public\\.${name}\\(.*\\) FROM PUBLIC, anon, authenticated;`
      );
      expect(migration, `${name} 缺少 REVOKE 语句`).toMatch(pattern);
    }
  });

  it("保留 RLS 策略依赖的 is_admin 可调用性", () => {
    expect(migration).not.toMatch(/REVOKE ALL ON FUNCTION public\.is_admin\(/);
    expect(migration).not.toMatch(/REVOKE ALL ON FUNCTION public\.is_super_admin\(/);
    expect(migration).toContain("public.is_admin() / public.is_super_admin() 由 RLS 策略调用");
  });

  it("审核守卫允许 service_role 走受信任路径", () => {
    expect(migration).toContain("current_setting('request.jwt.claims', true)");
    expect(migration).toContain("IF claims_role = 'service_role' THEN");
    expect(migration).toContain("RETURN NEW;");
    expect(migration).toContain("NEW.status := 'pending';");
  });

  it("撤销未来函数的默认客户端 EXECUTE 权限", () => {
    expect(migration).toContain(
      "ALTER DEFAULT PRIVILEGES REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;"
    );
    expect(migration).toContain(
      "ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated;"
    );
  });
});

describe("migration 0004 支付表权限", () => {
  const paymentsMigration = readFileSync(
    path.join(process.cwd(), "supabase/migrations/0004_payments.sql"),
    "utf8"
  );

  it("订单与支付事件启用 RLS 且拒绝客户端写入", () => {
    for (const table of ["payment_orders", "payment_events", "payment_refunds", "payment_invoices"]) {
      expect(paymentsMigration).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
      expect(paymentsMigration).toContain(`REVOKE ALL ON public.${table} FROM anon, authenticated;`);
    }
    expect(paymentsMigration).toContain("GRANT SELECT ON public.payment_orders TO authenticated;");
  });

  it("通知类型包含支付与退款", () => {
    expect(paymentsMigration).toContain("'payment', 'payment_refund'");
  });
});
