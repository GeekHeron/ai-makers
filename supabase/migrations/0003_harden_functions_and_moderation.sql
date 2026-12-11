-- GEEKFORGE 增量 Migration 0003：收紧内部函数权限 + 修复审核回退
-- 依赖：0001_initial_schema.sql、0002_product_comments.sql
-- 幂等：全部语句可重复执行；不含破坏性 DDL。生产执行前仍请先备份。

-- ---------------------------------------------------------------------------
-- 背景
-- ---------------------------------------------------------------------------
-- P0-1：0001 的计数维护函数和触发器函数均为 SECURITY DEFINER，但 Postgres 默认
--       把 EXECUTE 授予 PUBLIC，Supabase 还会额外授予 anon/authenticated。
--       客户端可通过 PostgREST /rest/v1/rpc/<函数名> 直接篡改点赞、评分、申请数。
-- P0-2：内容编辑后经 service_role 重置为 pending 的复审流程，被
--       enforce_moderation_status() 静默改回 approved：
--       该函数用 public.is_admin() 判断，而 is_admin() 依赖 auth.uid()；
--       service_role 没有用户 sub，auth.uid() 为 NULL，因此被判定为非管理员。
--       本迁移让可信的服务端密钥（Postgres role = service_role）走受信任路径，
--       普通用户仍受原守卫约束。

-- ---------------------------------------------------------------------------
-- 1. 修复审核状态守卫：识别 service_role，保留普通用户守卫
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_moderation_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  claims_text text;
  claims_role text;
BEGIN
  -- PostgREST 会把当前请求的 JWT claims 放进 request.jwt.claims。
  -- secret key（sb_secret_... / 旧 service_role JWT）解析为 Postgres role = service_role。
  -- 该 GUC 由网关设置，客户端无法伪造为任意 role。
  claims_text := current_setting('request.jwt.claims', true);
  claims_role := NULL;

  IF claims_text IS NOT NULL AND claims_text <> '' THEN
    BEGIN
      claims_role := claims_text::jsonb ->> 'role';
    EXCEPTION WHEN invalid_text_representation THEN
      claims_role := NULL;
    END;
  END IF;

  -- 服务端专用密钥是受信任的管理路径：允许其直接设置任意 status。
  -- 编辑已发布内容后的 pending 重置、后台审核均依赖这条路径。
  IF claims_role = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' AND NEW.status <> 'pending' AND NOT public.is_admin() THEN
    NEW.status := 'pending';
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status AND NOT public.is_admin() THEN
    NEW.status := OLD.status;
  END IF;
  RETURN NEW;
END; $$;

COMMENT ON FUNCTION public.enforce_moderation_status() IS
  '审核状态守卫：普通用户提交/改动强制 pending；service_role 服务端调用为受信任路径，可设置状态。';

-- ---------------------------------------------------------------------------
-- 2. 撤销内部 SECURITY DEFINER 函数对客户端的 EXECUTE 权限
-- ---------------------------------------------------------------------------
-- 计数维护函数（只能通过数据库触发器或 service_role 内部调用）
REVOKE ALL ON FUNCTION public.adjust_post_like_count(integer, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.adjust_post_comment_count(integer, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.adjust_bookmark_count(integer, text, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.adjust_product_vote_count(integer, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.adjust_product_comment_count(integer, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.adjust_tool_favorite_count(integer, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.adjust_applicant_count(integer, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.refresh_tool_rating(uuid) FROM PUBLIC, anon, authenticated;

-- 触发器函数（仅由 CREATE TRIGGER 绑定，不应对外暴露）
REVOKE ALL ON FUNCTION public.trg_post_vote_after_insert() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_post_vote_after_delete() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_comment_after_insert() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_comment_after_delete() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_bookmark_after_insert() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_bookmark_after_delete() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_product_vote_after_insert() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_product_vote_after_delete() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_product_comment_ai() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_product_comment_ad() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_tool_fav_after_insert() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_tool_fav_after_delete() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_review_after_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_application_after_insert() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_application_after_delete() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_profile_privileges() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_moderation_status() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_comment_target() FROM PUBLIC, anon, authenticated;

-- 服务端内部仍可显式调用（泄漏该密钥等同数据库完全失陷，不属于本迁移的防护范围）
GRANT EXECUTE ON FUNCTION public.adjust_post_like_count(integer, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.adjust_post_comment_count(integer, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.adjust_bookmark_count(integer, text, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.adjust_product_vote_count(integer, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.adjust_product_comment_count(integer, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.adjust_tool_favorite_count(integer, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.adjust_applicant_count(integer, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.refresh_tool_rating(uuid) TO service_role;

-- 注意：public.is_admin() / public.is_super_admin() 由 RLS 策略调用，
--       public.set_updated_at() 由触发器调用，因此保留其既有 EXECUTE 权限。
--       is_admin() 只依据 auth.uid() 返回布尔值，不会越过 RLS 泄露数据。

-- ---------------------------------------------------------------------------
-- 3. 未来函数默认不授予客户端执行权限
-- ---------------------------------------------------------------------------
-- Postgres 的全局默认权限会授予 PUBLIC；先撤销全局默认，再撤销 Supabase 的显式默认。
-- 后续新增需要暴露给客户端的函数，必须在创建它的迁移里显式 GRANT，
-- 尤其是被 RLS 策略引用的函数（例如 is_admin()）需要 GRANT TO authenticated。
ALTER DEFAULT PRIVILEGES REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. 上线后验证（在 Supabase SQL Editor 执行，期望值见注释）
-- ---------------------------------------------------------------------------
-- SELECT has_function_privilege('anon', 'public.adjust_post_like_count(integer,uuid)', 'execute');          -- false
-- SELECT has_function_privilege('authenticated', 'public.refresh_tool_rating(uuid)', 'execute');           -- false
-- SELECT has_function_privilege('service_role', 'public.adjust_post_like_count(integer,uuid)', 'execute'); -- true
-- SELECT has_function_privilege('authenticated', 'public.is_admin()', 'execute');                          -- true（RLS 依赖）
--
-- 审核回退验证（用已有过审内容 id 替换，执行后应回到 pending，且触发器没有把它改回 approved）：
-- BEGIN;
-- SET LOCAL request.jwt.claims = '{"role":"service_role"}';
-- UPDATE public.posts SET status = 'pending' WHERE id = '<post-uuid>' RETURNING status;
-- ROLLBACK;

-- 回滚说明：权限可用 GRANT EXECUTE ... TO anon, authenticated, PUBLIC 恢复；
-- 审核守卫函数可用 0001 中的旧定义替换。回滚前请备份数据。
