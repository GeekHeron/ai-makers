-- GEEKFORGE · Product Hunt 风格产品发布升级
-- 只新增真实数据字段；所有默认值为空，不写入示例截图、评分或价格。
-- 未执行本迁移时，代码回退到 0001/0002 的列集合，收藏与更新日志显示「待补充」。

BEGIN;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS screenshots text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS features text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS use_cases text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS favorite_count integer NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_products_favorite_count
  ON public.products(favorite_count DESC) WHERE status = 'approved' AND deleted_at IS NULL;

REVOKE UPDATE (favorite_count) ON public.products FROM authenticated;

CREATE TABLE IF NOT EXISTS public.product_favorites (
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (product_id, user_id)
);

ALTER TABLE public.product_favorites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "product_favorites_read_all" ON public.product_favorites;
CREATE POLICY "product_favorites_read_all" ON public.product_favorites
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "product_favorites_insert_own" ON public.product_favorites;
CREATE POLICY "product_favorites_insert_own" ON public.product_favorites
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "product_favorites_delete_own" ON public.product_favorites;
CREATE POLICY "product_favorites_delete_own" ON public.product_favorites
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.product_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  version text,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 80),
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 5000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_updates_product_created
  ON public.product_updates(product_id, created_at DESC);

ALTER TABLE public.product_updates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "product_updates_read_approved" ON public.product_updates;
CREATE POLICY "product_updates_read_approved" ON public.product_updates
  FOR SELECT TO anon, authenticated USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND p.status = 'approved' AND p.deleted_at IS NULL
    )
  );

DROP POLICY IF EXISTS "product_updates_manage_owner" ON public.product_updates;
CREATE POLICY "product_updates_manage_owner" ON public.product_updates
  FOR ALL TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND p.owner_id = auth.uid()
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND p.owner_id = auth.uid()
    )
  );

CREATE OR REPLACE FUNCTION public.adjust_product_favorite_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.products SET favorite_count = favorite_count + 1 WHERE id = NEW.product_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.products SET favorite_count = GREATEST(favorite_count - 1, 0) WHERE id = OLD.product_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.adjust_product_favorite_count() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.adjust_product_favorite_count() TO service_role;

DROP TRIGGER IF EXISTS trg_product_favorite_after_insert ON public.product_favorites;
CREATE TRIGGER trg_product_favorite_after_insert
  AFTER INSERT ON public.product_favorites
  FOR EACH ROW EXECUTE FUNCTION public.adjust_product_favorite_count();

DROP TRIGGER IF EXISTS trg_product_favorite_after_delete ON public.product_favorites;
CREATE TRIGGER trg_product_favorite_after_delete
  AFTER DELETE ON public.product_favorites
  FOR EACH ROW EXECUTE FUNCTION public.adjust_product_favorite_count();

COMMIT;

-- 验证：以下应返回 products 的 4 个新列以及两张新表。
-- SELECT column_name FROM information_schema.columns
-- WHERE table_schema='public' AND table_name='products'
--   AND column_name IN ('screenshots','features','use_cases','favorite_count');
-- SELECT tablename FROM pg_tables WHERE schemaname='public'
--   AND tablename IN ('product_favorites','product_updates');
