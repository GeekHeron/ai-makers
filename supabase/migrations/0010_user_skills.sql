-- GEEKFORGE · 用户技能标签
-- 只增加一个公开、由本人维护的字段；不引入积分/等级分值。

BEGIN;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS skills text[] NOT NULL DEFAULT '{}';

-- 0001 对 profiles 整表 REVOKE UPDATE 后按列授权，这里同步开放新列给本人。
GRANT UPDATE (skills) ON public.profiles TO authenticated;

COMMIT;

-- 验证：
-- SELECT column_name, data_type FROM information_schema.columns
-- WHERE table_schema='public' AND table_name='profiles' AND column_name='skills';
