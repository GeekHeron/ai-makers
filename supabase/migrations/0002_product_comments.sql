-- GEEKFORGE 增量 Migration：产品评论表（幂等，可重复执行）
-- 需求：AI 产品详情页支持用户评论。初始 schema 未包含该表，此处补齐。
-- 依赖：0001_initial_schema.sql（profiles / products / is_admin / set_updated_at）

-- ---------------------------------------------------------------------------
-- 1. 表结构
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.product_comments(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  is_deleted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_comments_product ON public.product_comments (product_id, created_at);

-- ---------------------------------------------------------------------------
-- 2. 计数维护（products.comment_count）
-- ---------------------------------------------------------------------------
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS comment_count integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.adjust_product_comment_count(delta integer, target uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.products SET comment_count = GREATEST(0, comment_count + delta) WHERE id = target;
END; $$;

CREATE OR REPLACE FUNCTION public.trg_product_comment_ai() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.adjust_product_comment_count(1, NEW.product_id); RETURN NEW; END; $$;

CREATE OR REPLACE FUNCTION public.trg_product_comment_ad() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.adjust_product_comment_count(-1, OLD.product_id); RETURN OLD; END; $$;

DROP TRIGGER IF EXISTS trg_product_comment_ai ON public.product_comments;
CREATE TRIGGER trg_product_comment_ai AFTER INSERT ON public.product_comments FOR EACH ROW EXECUTE FUNCTION public.trg_product_comment_ai();
DROP TRIGGER IF EXISTS trg_product_comment_ad ON public.product_comments;
CREATE TRIGGER trg_product_comment_ad AFTER DELETE ON public.product_comments FOR EACH ROW EXECUTE FUNCTION public.trg_product_comment_ad();

DROP TRIGGER IF EXISTS trg_product_comments_updated ON public.product_comments;
CREATE TRIGGER trg_product_comments_updated BEFORE UPDATE ON public.product_comments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 可信计数禁止客户端直接更新
REVOKE UPDATE (comment_count) ON public.products FROM authenticated;

-- ---------------------------------------------------------------------------
-- 3. RLS
-- ---------------------------------------------------------------------------
ALTER TABLE public.product_comments ENABLE ROW LEVEL SECURITY;

-- 管理员全权
DROP POLICY IF EXISTS p_product_comments_admin_all ON public.product_comments;
CREATE POLICY p_product_comments_admin_all ON public.product_comments FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 公开读：仅已审核且未删除产品的评论
DROP POLICY IF EXISTS p_product_comments_read ON public.product_comments;
CREATE POLICY p_product_comments_read ON public.product_comments FOR SELECT TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.status = 'approved' AND p.deleted_at IS NULL)
);

-- 作者可插入（评论必须绑定已审核产品，由服务端 API 二次校验）
DROP POLICY IF EXISTS p_product_comments_insert ON public.product_comments;
CREATE POLICY p_product_comments_insert ON public.product_comments FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid());

-- 作者可改删自己的评论
DROP POLICY IF EXISTS p_product_comments_update ON public.product_comments;
CREATE POLICY p_product_comments_update ON public.product_comments FOR UPDATE TO authenticated USING (author_id = auth.uid()) WITH CHECK (author_id = auth.uid());
DROP POLICY IF EXISTS p_product_comments_delete ON public.product_comments;
CREATE POLICY p_product_comments_delete ON public.product_comments FOR DELETE TO authenticated USING (author_id = auth.uid());

-- 回滚提示：DROP TRIGGER IF EXISTS ...; DROP POLICY IF EXISTS ...; DROP TABLE IF EXISTS public.product_comments;
-- 生产环境回滚前请先备份数据。
