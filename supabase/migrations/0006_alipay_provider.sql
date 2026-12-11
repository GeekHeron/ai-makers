-- GEEKFORGE · 0006：允许支付宝作为支付渠道
-- 0004 的 payment_orders.provider CHECK 只允许 wechat/mock，需放宽以写入支付宝订单。
-- 幂等设计：DROP CONSTRAINT IF EXISTS 后按同名重建；生产执行前先备份。
-- 本迁移只改约束，不触碰数据；已有 wechat/mock 订单不受影响。

ALTER TABLE public.payment_orders
  DROP CONSTRAINT IF EXISTS payment_orders_provider_check;

ALTER TABLE public.payment_orders
  ADD CONSTRAINT payment_orders_provider_check
  CHECK (provider IN ('wechat', 'alipay', 'mock'));

-- 验证（在 Supabase SQL Editor 执行）：
-- SELECT conname, pg_get_constraintdef(oid)
-- FROM pg_constraint
-- WHERE conrelid = 'public.payment_orders'::regclass AND conname = 'payment_orders_provider_check';
-- 期望：CHECK ((provider = ANY (ARRAY['wechat'::text, 'alipay'::text, 'mock'::text])))
