-- GEEKFORGE · 未来商业模式能力预留
-- 仅增加惰性字段与权限，不引入付费墙、不限制任何现有功能、不展示营销位。
-- 字段默认关闭/免费，只有运营方通过后台或服务角色显式设置才会生效。

BEGIN;

-- 创客高级会员：默认 free，仅作为身份标记，当前不影响任何权益。
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS membership_tier text NOT NULL DEFAULT 'free'
    CHECK (membership_tier IN ('free', 'creator', 'enterprise'));

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_featured_creator boolean NOT NULL DEFAULT false;

-- 工具/产品推荐位：默认关闭，前端不会自动展示任何推广内容。
ALTER TABLE public.ai_tools
  ADD COLUMN IF NOT EXISTS is_promoted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS promotion_note text;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS is_promoted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS promotion_note text;

-- 商业撮合与服务商合作已有 services / market_requests / applications 表承载，无需新建付费表。
-- 防止普通用户自行修改运营字段。
REVOKE UPDATE (membership_tier, is_featured_creator) ON public.profiles FROM authenticated;
REVOKE UPDATE (is_promoted, promotion_note) ON public.ai_tools FROM authenticated;
REVOKE UPDATE (is_promoted, promotion_note) ON public.products FROM authenticated;

COMMIT;

-- 验证：所有新增字段默认 free / false / NULL，现有功能不受影响。
-- SELECT column_name, column_default FROM information_schema.columns
-- WHERE table_schema='public' AND column_name IN
-- ('membership_tier','is_featured_creator','is_promoted','promotion_note');
