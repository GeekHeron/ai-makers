-- GEEKFORGE 增量 Migration 0004：支付闭环（订单 / 事件幂等 / 退款 / 发票）
-- 依赖：0001_initial_schema.sql、0002_product_comments.sql、0003_harden_functions_and_moderation.sql
-- 幂等：IF NOT EXISTS / DROP POLICY IF EXISTS / CHECK 约束按名重建；生产执行前先备份。
-- 说明：本迁移只定义数据模型与权限，不含任何商户密钥；真实收款由 0005 之后的应用代码与环境变量完成。

-- ---------------------------------------------------------------------------
-- 1. 服务增加机器可读价格（旧 price_info 仅展示文本，不能用于下单）
-- ---------------------------------------------------------------------------
ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS price_cents integer CHECK (price_cents IS NULL OR (price_cents >= 100 AND price_cents <= 100000000));

COMMENT ON COLUMN public.services.price_cents IS '在线支付价格，单位分；为空表示该服务仅支持线下联系，不支持在线下单。';

-- ---------------------------------------------------------------------------
-- 2. 订单表
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no text NOT NULL UNIQUE,
  buyer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  seller_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  service_id uuid NOT NULL REFERENCES public.services(id) ON DELETE RESTRICT,
  title text NOT NULL,
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  currency text NOT NULL DEFAULT 'CNY',
  platform_fee_cents integer NOT NULL DEFAULT 0 CHECK (platform_fee_cents >= 0),
  seller_amount_cents integer NOT NULL CHECK (seller_amount_cents >= 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'cancelled', 'refunded', 'partially_refunded')),
  provider text NOT NULL DEFAULT 'wechat' CHECK (provider IN ('wechat', 'mock')),
  provider_trade_no text,
  qr_code_url text,
  paid_at timestamptz,
  refunded_cents integer NOT NULL DEFAULT 0 CHECK (refunded_cents >= 0),
  invoice_title text,
  invoice_tax_no text,
  invoice_email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT payment_orders_refund_le_amount CHECK (refunded_cents <= amount_cents)
);

CREATE INDEX IF NOT EXISTS idx_payment_orders_buyer ON public.payment_orders (buyer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_orders_seller ON public.payment_orders (seller_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_orders_status ON public.payment_orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_orders_trade_no ON public.payment_orders (provider_trade_no) WHERE provider_trade_no IS NOT NULL;

-- ---------------------------------------------------------------------------
-- 3. 支付事件（回调幂等）
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  event_id text NOT NULL,
  event_type text NOT NULL,
  order_no text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, event_id)
);

-- ---------------------------------------------------------------------------
-- 4. 退款记录
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.payment_orders(id) ON DELETE RESTRICT,
  refund_no text NOT NULL UNIQUE,
  provider_refund_no text,
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  reason text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payment_refunds_order ON public.payment_refunds (order_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- 5. 发票申请（仅记录申请信息；真实电子发票对接税局/支付渠道属后续阶段）
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL UNIQUE REFERENCES public.payment_orders(id) ON DELETE RESTRICT,
  title text NOT NULL,
  tax_no text,
  email text NOT NULL,
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'issued', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 6. 通知类型扩展（订单支付/退款）
-- ---------------------------------------------------------------------------
ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check CHECK (
  type IN ('comment', 'vote', 'follow', 'application', 'application_result', 'review_result', 'system', 'payment', 'payment_refund')
);

-- ---------------------------------------------------------------------------
-- 7. 自动维护 updated_at（复用 0001 的普通函数，非 SECURITY DEFINER）
-- ---------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_payment_orders_updated ON public.payment_orders;
CREATE TRIGGER trg_payment_orders_updated BEFORE UPDATE ON public.payment_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_payment_refunds_updated ON public.payment_refunds;
CREATE TRIGGER trg_payment_refunds_updated BEFORE UPDATE ON public.payment_refunds FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 8. RLS：客户端只读自己的订单；所有写操作走服务端 service_role
-- ---------------------------------------------------------------------------
ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_invoices ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.payment_orders FROM anon, authenticated;
REVOKE ALL ON public.payment_events FROM anon, authenticated;
REVOKE ALL ON public.payment_refunds FROM anon, authenticated;
REVOKE ALL ON public.payment_invoices FROM anon, authenticated;

GRANT SELECT ON public.payment_orders TO authenticated;
GRANT SELECT ON public.payment_refunds TO authenticated;
GRANT SELECT ON public.payment_invoices TO authenticated;

DROP POLICY IF EXISTS p_payment_orders_read ON public.payment_orders;
CREATE POLICY p_payment_orders_read ON public.payment_orders FOR SELECT TO authenticated USING (
  buyer_id = auth.uid() OR seller_id = auth.uid() OR public.is_admin()
);

DROP POLICY IF EXISTS p_payment_refunds_read ON public.payment_refunds;
CREATE POLICY p_payment_refunds_read ON public.payment_refunds FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.payment_orders o WHERE o.id = order_id AND (o.buyer_id = auth.uid() OR o.seller_id = auth.uid()))
  OR public.is_admin()
);

DROP POLICY IF EXISTS p_payment_invoices_read ON public.payment_invoices;
CREATE POLICY p_payment_invoices_read ON public.payment_invoices FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.payment_orders o WHERE o.id = order_id AND (o.buyer_id = auth.uid() OR o.seller_id = auth.uid()))
  OR public.is_admin()
);

-- payment_events 无客户端策略：拒绝一切客户端访问，仅服务端可写。

-- ---------------------------------------------------------------------------
-- 9. 上线验证
-- ---------------------------------------------------------------------------
-- SELECT column_name FROM information_schema.columns WHERE table_name='payment_orders' ORDER BY ordinal_position;
-- SELECT has_table_privilege('authenticated','public.payment_orders','INSERT'); -- false
-- SELECT has_table_privilege('authenticated','public.payment_orders','SELECT'); -- true

-- 回滚说明：DROP TABLE IF EXISTS payment_invoices, payment_refunds, payment_events, payment_orders;
-- ALTER TABLE public.services DROP COLUMN IF EXISTS price_cents;
-- 恢复 notifications_type_check 为 0001 中的原始枚举。回滚前请备份。
