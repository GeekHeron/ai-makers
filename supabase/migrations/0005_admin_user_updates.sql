-- 修复后台「设置管理员 / 认证 / 封禁」返回 500 的问题。
--
-- 根因：0001 迁移把 profiles 的表级 UPDATE 从 authenticated 收回，只授予
-- (username, display_name, avatar_url, bio) 四个非敏感列的列级 UPDATE。
-- 因此后台用用户会话直接更新 role / is_banned / is_verified 会先被 PostgreSQL
-- 拒绝：permission denied for table profiles。
--
-- 解决：用一个 SECURITY DEFINER 的 RPC 在服务端更新敏感字段。RPC 内部先用
-- public.is_super_admin() 校验调用者身份，再由函数所有者权限执行 UPDATE；
-- 触发器 enforce_profile_privileges() 仍会看到调用者的 auth.uid()，因此不会绕过权限模型。

CREATE OR REPLACE FUNCTION public.admin_update_user(
  p_user_id uuid,
  p_role text DEFAULT NULL,
  p_is_banned boolean DEFAULT NULL,
  p_is_verified boolean DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION '仅超级管理员可修改用户角色、认证或封禁状态';
  END IF;

  IF p_role IS NOT NULL AND p_role NOT IN ('member', 'verified', 'moderator', 'admin') THEN
    RAISE EXCEPTION '无效的用户角色: %', p_role;
  END IF;

  UPDATE public.profiles
  SET
    role = COALESCE(p_role::public.user_role, role),
    is_banned = COALESCE(p_is_banned, is_banned),
    is_verified = COALESCE(p_is_verified, is_verified),
    updated_at = now()
  WHERE id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION '用户不存在';
  END IF;
END;
$$;

-- 0003 已收紧函数默认权限，这里必须显式授权。
REVOKE ALL ON FUNCTION public.admin_update_user(uuid, text, boolean, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_update_user(uuid, text, boolean, boolean) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_update_user(uuid, text, boolean, boolean) TO authenticated;
