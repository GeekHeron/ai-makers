-- GEEKFORGE · 商业撮合机制
-- 新增真实撮合字段与申请流程；联系方式单独存表，公开查询永远不返回。
-- 未执行本迁移时，代码回退到旧字段，联系与需求申请入口显示「需执行 0009 迁移」。

BEGIN;

-- 联系人信息：独立表 + 仅本人 RLS，公开资料表不含任何联系方式。
CREATE TABLE IF NOT EXISTS public.user_contacts (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  email text,
  phone text,
  wechat text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_contacts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_contacts_owner_select" ON public.user_contacts;
CREATE POLICY "user_contacts_owner_select" ON public.user_contacts
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_contacts_owner_insert" ON public.user_contacts;
CREATE POLICY "user_contacts_owner_insert" ON public.user_contacts
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_contacts_owner_update" ON public.user_contacts;
CREATE POLICY "user_contacts_owner_update" ON public.user_contacts
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER IF NOT EXISTS trg_user_contacts_updated
  BEFORE UPDATE ON public.user_contacts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 项目撮合字段
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS tech_requirements text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS collaboration_status text NOT NULL DEFAULT 'open'
    CHECK (collaboration_status IN ('open', 'in_progress', 'matched', 'completed', 'closed'));

-- 商业需求撮合字段
ALTER TABLE public.market_requests
  ADD COLUMN IF NOT EXISTS tech_requirements text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS project_duration text,
  ADD COLUMN IF NOT EXISTS collaboration_status text NOT NULL DEFAULT 'open'
    CHECK (collaboration_status IN ('open', 'in_progress', 'matched', 'completed', 'closed')),
  ADD COLUMN IF NOT EXISTS completion_status text NOT NULL DEFAULT 'not_started'
    CHECK (completion_status IN ('not_started', 'in_progress', 'completed'));

-- 服务商申请：一人一需求一条，状态由需求方处理。
CREATE TABLE IF NOT EXISTS public.market_request_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.market_requests(id) ON DELETE CASCADE,
  applicant_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message text NOT NULL CHECK (char_length(message) BETWEEN 5 AND 2000),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (request_id, applicant_id)
);

CREATE INDEX IF NOT EXISTS idx_request_applications_request
  ON public.market_request_applications(request_id, created_at DESC);

ALTER TABLE public.market_request_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "request_apps_select_participant" ON public.market_request_applications;
CREATE POLICY "request_apps_select_participant" ON public.market_request_applications
  FOR SELECT TO authenticated USING (
    applicant_id = auth.uid() OR EXISTS (
      SELECT 1 FROM public.market_requests r WHERE r.id = request_id AND r.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "request_apps_insert_self" ON public.market_request_applications;
CREATE POLICY "request_apps_insert_self" ON public.market_request_applications
  FOR INSERT TO authenticated WITH CHECK (applicant_id = auth.uid());

DROP POLICY IF EXISTS "request_apps_update_owner" ON public.market_request_applications;
CREATE POLICY "request_apps_update_owner" ON public.market_request_applications
  FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.market_requests r WHERE r.id = request_id AND r.user_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM public.market_requests r WHERE r.id = request_id AND r.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "request_apps_delete_self" ON public.market_request_applications;
CREATE POLICY "request_apps_delete_self" ON public.market_request_applications
  FOR DELETE TO authenticated USING (applicant_id = auth.uid());

CREATE TRIGGER IF NOT EXISTS trg_request_apps_updated
  BEFORE UPDATE ON public.market_request_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

COMMIT;

-- 验证：
-- SELECT column_name FROM information_schema.columns WHERE table_schema='public'
--   AND table_name IN ('projects','market_requests')
--   AND column_name IN ('tech_requirements','collaboration_status','project_duration','completion_status');
-- SELECT tablename FROM pg_tables WHERE schemaname='public'
--   AND tablename IN ('user_contacts','market_request_applications');
