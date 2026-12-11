-- GEEKFORGE · AI 工具导航升级
-- 仅补充真实数据字段，不写入任何示例价格、评分或功能参数。
-- 未执行本迁移时，代码自动回退到 0001 的列集合，页面不会报错。

BEGIN;

-- 分类父子层级：sort_order 仍是同级排序依据。
ALTER TABLE public.tool_categories
  ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES public.tool_categories(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_tool_categories_parent
  ON public.tool_categories(parent_id);

-- 工具扩展字段：新增列均为中性默认值，等待运营方/用户据实填写。
ALTER TABLE public.ai_tools
  ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS use_cases text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS pros text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS cons text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS tutorial text,
  ADD COLUMN IF NOT EXISTS editor_pick boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_tools_editor_pick
  ON public.ai_tools(editor_pick) WHERE status = 'approved';

CREATE INDEX IF NOT EXISTS idx_tools_tags
  ON public.ai_tools USING gin(tags);

COMMIT;

-- 验证（可选）：迁移后应返回 7 个新增列及 parent_id。
-- SELECT column_name FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'ai_tools'
--   AND column_name IN ('tags','use_cases','pros','cons','tutorial','editor_pick')
-- UNION ALL
-- SELECT 'parent_id' WHERE EXISTS (
--   SELECT 1 FROM information_schema.columns
--   WHERE table_schema = 'public' AND table_name = 'tool_categories' AND column_name = 'parent_id'
-- );
