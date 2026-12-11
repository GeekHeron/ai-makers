-- GEEKFORGE 初始 Migration（幂等，可重复执行）
-- 目标：PostgreSQL 15+ / Supabase。所有业务表启用 RLS。
-- 注意：service_role 密钥仅存在于服务端环境变量，绝不进入 NEXT_PUBLIC_。

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ---------------------------------------------------------------------------
-- 1. 枚举类型（幂等）
-- ---------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('member', 'verified', 'moderator', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.moderation_status AS ENUM ('pending', 'approved', 'rejected', 'suspended');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ---------------------------------------------------------------------------
-- 2. 通用函数
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- 注意：此处使用 plpgsql（函数体延迟解析），因为 public.profiles 在下方"表结构"章节才创建。
-- 若用 LANGUAGE sql，PostgreSQL 会在创建函数时即解析表引用导致失败。
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('moderator', 'admin') AND is_banned = false
  );
END; $$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_banned = false
  );
END; $$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, avatar_url, username)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url',
    lower(regexp_replace(split_part(NEW.email, '@', 1), '[^a-zA-Z0-9_]', '', 'g')) || '_' || substr(NEW.id::text, 1, 6)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END; $$;

-- ---------------------------------------------------------------------------
-- 3. 表结构
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  display_name text NOT NULL DEFAULT '创客',
  avatar_url text,
  bio text,
  role public.user_role NOT NULL DEFAULT 'member',
  is_verified boolean NOT NULL DEFAULT false,
  is_banned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  slug text UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 4 AND 200),
  excerpt text,
  content text NOT NULL,
  cover_url text,
  status public.moderation_status NOT NULL DEFAULT 'pending',
  is_featured boolean NOT NULL DEFAULT false,
  view_count integer NOT NULL DEFAULT 0,
  like_count integer NOT NULL DEFAULT 0,
  comment_count integer NOT NULL DEFAULT 0,
  bookmark_count integer NOT NULL DEFAULT 0,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.post_tags (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, tag_id)
);

CREATE TABLE IF NOT EXISTS public.comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.comments(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  is_deleted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.post_votes (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.bookmarks (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('post', 'product', 'tool', 'service')),
  target_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, target_type, target_id)
);

CREATE TABLE IF NOT EXISTS public.user_follows (
  follower_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

CREATE TABLE IF NOT EXISTS public.tool_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  slug text UNIQUE NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_tools (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES public.tool_categories(id) ON DELETE SET NULL,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text NOT NULL,
  website_url text NOT NULL,
  logo_url text,
  pricing_type text NOT NULL DEFAULT 'freemium' CHECK (pricing_type IN ('free', 'freemium', 'paid')),
  price_info text,
  rating numeric(2,1) NOT NULL DEFAULT 0,
  review_count integer NOT NULL DEFAULT 0,
  favorite_count integer NOT NULL DEFAULT 0,
  status public.moderation_status NOT NULL DEFAULT 'pending',
  submitted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.tool_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tool_id uuid NOT NULL REFERENCES public.ai_tools(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  content text NOT NULL CHECK (char_length(content) BETWEEN 2 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tool_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.tool_favorites (
  tool_id uuid NOT NULL REFERENCES public.ai_tools(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tool_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  category text NOT NULL,
  description text NOT NULL,
  content text,
  logo_url text,
  cover_url text,
  website_url text,
  video_url text,
  tags text[] NOT NULL DEFAULT '{}',
  status public.moderation_status NOT NULL DEFAULT 'pending',
  is_featured boolean NOT NULL DEFAULT false,
  view_count integer NOT NULL DEFAULT 0,
  vote_count integer NOT NULL DEFAULT 0,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_votes (
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (product_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 4 AND 200),
  description text NOT NULL,
  stage text NOT NULL CHECK (stage IN ('idea', 'prototype', 'pilot', 'growth')),
  industry text NOT NULL,
  budget text,
  cooperation_type text,
  roles text[] NOT NULL DEFAULT '{}',
  status public.moderation_status NOT NULL DEFAULT 'pending',
  applicant_count integer NOT NULL DEFAULT 0,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.project_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  applicant_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message text NOT NULL CHECK (char_length(message) BETWEEN 5 AND 2000),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, applicant_id)
);

CREATE TABLE IF NOT EXISTS public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL,
  description text NOT NULL,
  price_info text,
  status public.moderation_status NOT NULL DEFAULT 'pending',
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.market_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL,
  description text NOT NULL,
  budget text,
  status public.moderation_status NOT NULL DEFAULT 'pending',
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('comment', 'vote', 'follow', 'application', 'application_result', 'review_result', 'system')),
  title text NOT NULL,
  content text,
  link text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('post', 'comment', 'tool', 'product', 'project', 'service', 'user')),
  target_id uuid NOT NULL,
  reason text NOT NULL CHECK (reason IN ('spam', 'abuse', 'illegal', 'copyright', 'fraud', 'other')),
  detail text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved', 'rejected')),
  handled_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action text NOT NULL,
  target_type text,
  target_id uuid,
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '新对话',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content text NOT NULL,
  tokens_used integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  conversation_id uuid REFERENCES public.ai_conversations(id) ON DELETE SET NULL,
  prompt_tokens integer NOT NULL DEFAULT 0,
  completion_tokens integer NOT NULL DEFAULT 0,
  success boolean NOT NULL DEFAULT true,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 4. 索引（幂等）
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_posts_status_created ON public.posts (status, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_posts_category ON public.posts (category_id);
CREATE INDEX IF NOT EXISTS idx_posts_author ON public.posts (author_id);
CREATE INDEX IF NOT EXISTS idx_posts_title_trgm ON public.posts USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_comments_post ON public.comments (post_id, created_at);
CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON public.bookmarks (user_id);
CREATE INDEX IF NOT EXISTS idx_tools_status_category ON public.ai_tools (status, category_id);
CREATE INDEX IF NOT EXISTS idx_tools_name_trgm ON public.ai_tools USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_status_created ON public.products (status, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON public.products USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_projects_status ON public.projects (status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_projects_title_trgm ON public.projects USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_services_status ON public.services (status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_requests_status ON public.market_requests (status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications (user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports (status);
CREATE INDEX IF NOT EXISTS idx_audit_created ON public.audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_user ON public.ai_conversations (user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_messages_conversation ON public.ai_messages (conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ai_usage_user ON public.ai_usage_logs (user_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- 5. 触发器：更新时间、计数维护、权限约束
-- ---------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_profiles_updated ON public.profiles;
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_posts_updated ON public.posts;
CREATE TRIGGER trg_posts_updated BEFORE UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_comments_updated ON public.comments;
CREATE TRIGGER trg_comments_updated BEFORE UPDATE ON public.comments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_tools_updated ON public.ai_tools;
CREATE TRIGGER trg_tools_updated BEFORE UPDATE ON public.ai_tools FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_reviews_updated ON public.tool_reviews;
CREATE TRIGGER trg_reviews_updated BEFORE UPDATE ON public.tool_reviews FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_products_updated ON public.products;
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_projects_updated ON public.projects;
CREATE TRIGGER trg_projects_updated BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_applications_updated ON public.project_applications;
CREATE TRIGGER trg_applications_updated BEFORE UPDATE ON public.project_applications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_services_updated ON public.services;
CREATE TRIGGER trg_services_updated BEFORE UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_requests_updated ON public.market_requests;
CREATE TRIGGER trg_requests_updated BEFORE UPDATE ON public.market_requests FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_reports_updated ON public.reports;
CREATE TRIGGER trg_reports_updated BEFORE UPDATE ON public.reports FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS trg_conversations_updated ON public.ai_conversations;
CREATE TRIGGER trg_conversations_updated BEFORE UPDATE ON public.ai_conversations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_auth_user_created ON auth.users;
CREATE TRIGGER trg_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 计数维护函数（SECURITY DEFINER，避免用户直接修改可信统计字段）
CREATE OR REPLACE FUNCTION public.adjust_post_like_count(delta integer, target uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN UPDATE public.posts SET like_count = GREATEST(0, like_count + delta) WHERE id = target; END; $$;

CREATE OR REPLACE FUNCTION public.adjust_post_comment_count(delta integer, target uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN UPDATE public.posts SET comment_count = GREATEST(0, comment_count + delta) WHERE id = target; END; $$;

CREATE OR REPLACE FUNCTION public.adjust_bookmark_count(delta integer, kind text, target uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF kind = 'post' THEN
    UPDATE public.posts SET bookmark_count = GREATEST(0, bookmark_count + delta) WHERE id = target;
  END IF;
END; $$;

CREATE OR REPLACE FUNCTION public.adjust_product_vote_count(delta integer, target uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN UPDATE public.products SET vote_count = GREATEST(0, vote_count + delta) WHERE id = target; END; $$;

CREATE OR REPLACE FUNCTION public.adjust_tool_favorite_count(delta integer, target uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN UPDATE public.ai_tools SET favorite_count = GREATEST(0, favorite_count + delta) WHERE id = target; END; $$;

CREATE OR REPLACE FUNCTION public.refresh_tool_rating(target uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.ai_tools t SET
    rating = COALESCE((SELECT round(avg(r.rating)::numeric, 1) FROM public.tool_reviews r WHERE r.tool_id = target), 0),
    review_count = (SELECT count(*)::integer FROM public.tool_reviews r WHERE r.tool_id = target)
  WHERE t.id = target;
END; $$;

CREATE OR REPLACE FUNCTION public.adjust_applicant_count(delta integer, target uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN UPDATE public.projects SET applicant_count = GREATEST(0, applicant_count + delta) WHERE id = target; END; $$;

CREATE OR REPLACE FUNCTION public.trg_post_vote_after_insert() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.adjust_post_like_count(1, NEW.post_id); RETURN NEW; END; $$;
CREATE OR REPLACE FUNCTION public.trg_post_vote_after_delete() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.adjust_post_like_count(-1, OLD.post_id); RETURN OLD; END; $$;
CREATE OR REPLACE FUNCTION public.trg_comment_after_insert() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.adjust_post_comment_count(1, NEW.post_id); RETURN NEW; END; $$;
CREATE OR REPLACE FUNCTION public.trg_comment_after_delete() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.adjust_post_comment_count(-1, OLD.post_id); RETURN OLD; END; $$;
CREATE OR REPLACE FUNCTION public.trg_bookmark_after_insert() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.adjust_bookmark_count(1, NEW.target_type, NEW.target_id); RETURN NEW; END; $$;
CREATE OR REPLACE FUNCTION public.trg_bookmark_after_delete() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.adjust_bookmark_count(-1, OLD.target_type, OLD.target_id); RETURN OLD; END; $$;
CREATE OR REPLACE FUNCTION public.trg_product_vote_after_insert() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.adjust_product_vote_count(1, NEW.product_id); RETURN NEW; END; $$;
CREATE OR REPLACE FUNCTION public.trg_product_vote_after_delete() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.adjust_product_vote_count(-1, OLD.product_id); RETURN OLD; END; $$;
CREATE OR REPLACE FUNCTION public.trg_tool_fav_after_insert() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.adjust_tool_favorite_count(1, NEW.tool_id); RETURN NEW; END; $$;
CREATE OR REPLACE FUNCTION public.trg_tool_fav_after_delete() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.adjust_tool_favorite_count(-1, OLD.tool_id); RETURN OLD; END; $$;
CREATE OR REPLACE FUNCTION public.trg_review_after_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.refresh_tool_rating(COALESCE(NEW.tool_id, OLD.tool_id));
  RETURN COALESCE(NEW, OLD);
END; $$;
CREATE OR REPLACE FUNCTION public.trg_application_after_insert() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.adjust_applicant_count(1, NEW.project_id); RETURN NEW; END; $$;
CREATE OR REPLACE FUNCTION public.trg_application_after_delete() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.adjust_applicant_count(-1, OLD.project_id); RETURN OLD; END; $$;

DROP TRIGGER IF EXISTS trg_post_vote_ai ON public.post_votes;
CREATE TRIGGER trg_post_vote_ai AFTER INSERT ON public.post_votes FOR EACH ROW EXECUTE FUNCTION public.trg_post_vote_after_insert();
DROP TRIGGER IF EXISTS trg_post_vote_ad ON public.post_votes;
CREATE TRIGGER trg_post_vote_ad AFTER DELETE ON public.post_votes FOR EACH ROW EXECUTE FUNCTION public.trg_post_vote_after_delete();
DROP TRIGGER IF EXISTS trg_comment_ai ON public.comments;
CREATE TRIGGER trg_comment_ai AFTER INSERT ON public.comments FOR EACH ROW EXECUTE FUNCTION public.trg_comment_after_insert();
DROP TRIGGER IF EXISTS trg_comment_ad ON public.comments;
CREATE TRIGGER trg_comment_ad AFTER DELETE ON public.comments FOR EACH ROW EXECUTE FUNCTION public.trg_comment_after_delete();
DROP TRIGGER IF EXISTS trg_bookmark_ai ON public.bookmarks;
CREATE TRIGGER trg_bookmark_ai AFTER INSERT ON public.bookmarks FOR EACH ROW EXECUTE FUNCTION public.trg_bookmark_after_insert();
DROP TRIGGER IF EXISTS trg_bookmark_ad ON public.bookmarks;
CREATE TRIGGER trg_bookmark_ad AFTER DELETE ON public.bookmarks FOR EACH ROW EXECUTE FUNCTION public.trg_bookmark_after_delete();
DROP TRIGGER IF EXISTS trg_product_vote_ai ON public.product_votes;
CREATE TRIGGER trg_product_vote_ai AFTER INSERT ON public.product_votes FOR EACH ROW EXECUTE FUNCTION public.trg_product_vote_after_insert();
DROP TRIGGER IF EXISTS trg_product_vote_ad ON public.product_votes;
CREATE TRIGGER trg_product_vote_ad AFTER DELETE ON public.product_votes FOR EACH ROW EXECUTE FUNCTION public.trg_product_vote_after_delete();
DROP TRIGGER IF EXISTS trg_tool_fav_ai ON public.tool_favorites;
CREATE TRIGGER trg_tool_fav_ai AFTER INSERT ON public.tool_favorites FOR EACH ROW EXECUTE FUNCTION public.trg_tool_fav_after_insert();
DROP TRIGGER IF EXISTS trg_tool_fav_ad ON public.tool_favorites;
CREATE TRIGGER trg_tool_fav_ad AFTER DELETE ON public.tool_favorites FOR EACH ROW EXECUTE FUNCTION public.trg_tool_fav_after_delete();
DROP TRIGGER IF EXISTS trg_review_ai ON public.tool_reviews;
CREATE TRIGGER trg_review_ai AFTER INSERT OR UPDATE OR DELETE ON public.tool_reviews FOR EACH ROW EXECUTE FUNCTION public.trg_review_after_change();
DROP TRIGGER IF EXISTS trg_application_ai ON public.project_applications;
CREATE TRIGGER trg_application_ai AFTER INSERT ON public.project_applications FOR EACH ROW EXECUTE FUNCTION public.trg_application_after_insert();
DROP TRIGGER IF EXISTS trg_application_ad ON public.project_applications;
CREATE TRIGGER trg_application_ad AFTER DELETE ON public.project_applications FOR EACH ROW EXECUTE FUNCTION public.trg_application_after_delete();

-- 防止普通用户篡改敏感字段
CREATE OR REPLACE FUNCTION public.enforce_profile_privileges()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role OR NEW.is_banned IS DISTINCT FROM OLD.is_banned
     OR NEW.is_verified IS DISTINCT FROM OLD.is_verified THEN
    IF NOT public.is_admin() THEN
      RAISE EXCEPTION '无权修改角色、认证或封禁状态';
    END IF;
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_profile_privileges ON public.profiles;
CREATE TRIGGER trg_profile_privileges BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.enforce_profile_privileges();

CREATE OR REPLACE FUNCTION public.enforce_moderation_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status <> 'pending' AND NOT public.is_admin() THEN
    NEW.status := 'pending';
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status AND NOT public.is_admin() THEN
    NEW.status := OLD.status;
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_post_status_guard ON public.posts;
CREATE TRIGGER trg_post_status_guard BEFORE INSERT OR UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.enforce_moderation_status();
DROP TRIGGER IF EXISTS trg_tool_status_guard ON public.ai_tools;
CREATE TRIGGER trg_tool_status_guard BEFORE INSERT OR UPDATE ON public.ai_tools FOR EACH ROW EXECUTE FUNCTION public.enforce_moderation_status();
DROP TRIGGER IF EXISTS trg_product_status_guard ON public.products;
CREATE TRIGGER trg_product_status_guard BEFORE INSERT OR UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.enforce_moderation_status();
DROP TRIGGER IF EXISTS trg_project_status_guard ON public.projects;
CREATE TRIGGER trg_project_status_guard BEFORE INSERT OR UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.enforce_moderation_status();
DROP TRIGGER IF EXISTS trg_service_status_guard ON public.services;
CREATE TRIGGER trg_service_status_guard BEFORE INSERT OR UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION public.enforce_moderation_status();
DROP TRIGGER IF EXISTS trg_request_status_guard ON public.market_requests;
CREATE TRIGGER trg_request_status_guard BEFORE INSERT OR UPDATE ON public.market_requests FOR EACH ROW EXECUTE FUNCTION public.enforce_moderation_status();

-- 评论必须作用于已发布且未删除的帖子
CREATE OR REPLACE FUNCTION public.guard_comment_target()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target_status public.moderation_status;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT status INTO target_status FROM public.posts WHERE id = NEW.post_id AND deleted_at IS NULL;
    IF target_status IS DISTINCT FROM 'approved' THEN
      RAISE EXCEPTION '该帖子当前不允许评论';
    END IF;
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_comment_target_guard ON public.comments;
CREATE TRIGGER trg_comment_target_guard BEFORE INSERT ON public.comments FOR EACH ROW EXECUTE FUNCTION public.guard_comment_target();

-- ---------------------------------------------------------------------------
-- 6. RLS 策略（全部使用 DROP IF EXISTS + CREATE，保证幂等）
-- ---------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tool_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_tools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tool_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tool_favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;

DO $$ DECLARE t text; BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'profiles','categories','tags','posts','post_tags','comments','post_votes','bookmarks','user_follows',
    'tool_categories','ai_tools','tool_reviews','tool_favorites','products','product_votes','projects',
    'project_applications','services','market_requests','notifications','reports','audit_logs',
    'ai_conversations','ai_messages','ai_usage_logs'
  ]) LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'p_' || t || '_admin_all', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())', 'p_' || t || '_admin_all', t);
  END LOOP;
END $$;

-- profiles：所有人可读；用户仅可更新自己的非敏感字段（配合列级 GRANT 与触发器）
DROP POLICY IF EXISTS p_profiles_public_read ON public.profiles;
CREATE POLICY p_profiles_public_read ON public.profiles FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS p_profiles_own_update ON public.profiles;
CREATE POLICY p_profiles_own_update ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid() AND is_banned = false) WITH CHECK (id = auth.uid() AND is_banned = false);
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (username, display_name, avatar_url, bio) ON public.profiles TO authenticated;

-- 分类/标签：公开只读，管理员可写
DROP POLICY IF EXISTS p_categories_read ON public.categories;
CREATE POLICY p_categories_read ON public.categories FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS p_tags_read ON public.tags;
CREATE POLICY p_tags_read ON public.tags FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS p_tool_categories_read ON public.tool_categories;
CREATE POLICY p_tool_categories_read ON public.tool_categories FOR SELECT TO anon, authenticated USING (true);

-- posts：公开读已发布；作者管理自己的内容；状态字段由触发器保护
DROP POLICY IF EXISTS p_posts_public_read ON public.posts;
CREATE POLICY p_posts_public_read ON public.posts FOR SELECT TO anon, authenticated USING (status = 'approved' AND deleted_at IS NULL);
DROP POLICY IF EXISTS p_posts_owner_read ON public.posts;
CREATE POLICY p_posts_owner_read ON public.posts FOR SELECT TO authenticated USING (author_id = auth.uid());
DROP POLICY IF EXISTS p_posts_owner_insert ON public.posts;
CREATE POLICY p_posts_owner_insert ON public.posts FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid());
DROP POLICY IF EXISTS p_posts_owner_update ON public.posts;
CREATE POLICY p_posts_owner_update ON public.posts FOR UPDATE TO authenticated USING (author_id = auth.uid()) WITH CHECK (author_id = auth.uid());
DROP POLICY IF EXISTS p_posts_owner_delete ON public.posts;
CREATE POLICY p_posts_owner_delete ON public.posts FOR DELETE TO authenticated USING (author_id = auth.uid());

-- 可信统计字段禁止普通用户直接更新
REVOKE UPDATE (view_count, like_count, comment_count, bookmark_count, is_featured) ON public.posts FROM authenticated;
REVOKE UPDATE (vote_count, view_count, is_featured) ON public.products FROM authenticated;
REVOKE UPDATE (favorite_count, rating, review_count) ON public.ai_tools FROM authenticated;
REVOKE UPDATE (applicant_count) ON public.projects FROM authenticated;

DROP POLICY IF EXISTS p_post_tags_read ON public.post_tags;
CREATE POLICY p_post_tags_read ON public.post_tags FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS p_post_tags_write ON public.post_tags;
CREATE POLICY p_post_tags_write ON public.post_tags FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.author_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.author_id = auth.uid()));

-- comments：可读已发布帖子的评论；仅作者增改删自己的
DROP POLICY IF EXISTS p_comments_read ON public.comments;
CREATE POLICY p_comments_read ON public.comments FOR SELECT TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.status = 'approved' AND p.deleted_at IS NULL)
);
DROP POLICY IF EXISTS p_comments_insert ON public.comments;
CREATE POLICY p_comments_insert ON public.comments FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid());
DROP POLICY IF EXISTS p_comments_update ON public.comments;
CREATE POLICY p_comments_update ON public.comments FOR UPDATE TO authenticated USING (author_id = auth.uid()) WITH CHECK (author_id = auth.uid());
DROP POLICY IF EXISTS p_comments_delete ON public.comments;
CREATE POLICY p_comments_delete ON public.comments FOR DELETE TO authenticated USING (author_id = auth.uid());

-- 投票/收藏/关注：严格按 user_id 隔离
DROP POLICY IF EXISTS p_post_votes_all ON public.post_votes;
CREATE POLICY p_post_votes_all ON public.post_votes FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS p_bookmarks_all ON public.bookmarks;
CREATE POLICY p_bookmarks_all ON public.bookmarks FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS p_user_follows_read ON public.user_follows;
CREATE POLICY p_user_follows_read ON public.user_follows FOR SELECT TO authenticated USING (follower_id = auth.uid() OR following_id = auth.uid());
DROP POLICY IF EXISTS p_user_follows_insert ON public.user_follows;
CREATE POLICY p_user_follows_insert ON public.user_follows FOR INSERT TO authenticated WITH CHECK (follower_id = auth.uid());
DROP POLICY IF EXISTS p_user_follows_delete ON public.user_follows;
CREATE POLICY p_user_follows_delete ON public.user_follows FOR DELETE TO authenticated USING (follower_id = auth.uid());

-- 工具：公开读已审核；提交/评价/收藏按用户隔离
DROP POLICY IF EXISTS p_tools_read ON public.ai_tools;
CREATE POLICY p_tools_read ON public.ai_tools FOR SELECT TO anon, authenticated USING (status = 'approved');
DROP POLICY IF EXISTS p_tools_insert ON public.ai_tools;
CREATE POLICY p_tools_insert ON public.ai_tools FOR INSERT TO authenticated WITH CHECK (submitted_by = auth.uid());
DROP POLICY IF EXISTS p_tools_owner_update ON public.ai_tools;
CREATE POLICY p_tools_owner_update ON public.ai_tools FOR UPDATE TO authenticated USING (submitted_by = auth.uid()) WITH CHECK (submitted_by = auth.uid());
DROP POLICY IF EXISTS p_reviews_read ON public.tool_reviews;
CREATE POLICY p_reviews_read ON public.tool_reviews FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS p_reviews_insert ON public.tool_reviews;
CREATE POLICY p_reviews_insert ON public.tool_reviews FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS p_reviews_update ON public.tool_reviews;
CREATE POLICY p_reviews_update ON public.tool_reviews FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS p_reviews_delete ON public.tool_reviews;
CREATE POLICY p_reviews_delete ON public.tool_reviews FOR DELETE TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS p_tool_favorites_all ON public.tool_favorites;
CREATE POLICY p_tool_favorites_all ON public.tool_favorites FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- 产品：公开读已审核，作者管理自己的产品
DROP POLICY IF EXISTS p_products_read ON public.products;
CREATE POLICY p_products_read ON public.products FOR SELECT TO anon, authenticated USING (status = 'approved' AND deleted_at IS NULL);
DROP POLICY IF EXISTS p_products_owner_read ON public.products;
CREATE POLICY p_products_owner_read ON public.products FOR SELECT TO authenticated USING (owner_id = auth.uid());
DROP POLICY IF EXISTS p_products_owner_insert ON public.products;
CREATE POLICY p_products_owner_insert ON public.products FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
DROP POLICY IF EXISTS p_products_owner_update ON public.products;
CREATE POLICY p_products_owner_update ON public.products FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
DROP POLICY IF EXISTS p_products_owner_delete ON public.products;
CREATE POLICY p_products_owner_delete ON public.products FOR DELETE TO authenticated USING (owner_id = auth.uid());
DROP POLICY IF EXISTS p_product_votes_all ON public.product_votes;
CREATE POLICY p_product_votes_all ON public.product_votes FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- 项目与合作申请：申请人只能看到与自己相关的申请；项目负责人可处理申请
DROP POLICY IF EXISTS p_projects_read ON public.projects;
CREATE POLICY p_projects_read ON public.projects FOR SELECT TO anon, authenticated USING (status = 'approved' AND deleted_at IS NULL);
DROP POLICY IF EXISTS p_projects_owner_read ON public.projects;
CREATE POLICY p_projects_owner_read ON public.projects FOR SELECT TO authenticated USING (owner_id = auth.uid());
DROP POLICY IF EXISTS p_projects_owner_insert ON public.projects;
CREATE POLICY p_projects_owner_insert ON public.projects FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
DROP POLICY IF EXISTS p_projects_owner_update ON public.projects;
CREATE POLICY p_projects_owner_update ON public.projects FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
DROP POLICY IF EXISTS p_projects_owner_delete ON public.projects;
CREATE POLICY p_projects_owner_delete ON public.projects FOR DELETE TO authenticated USING (owner_id = auth.uid());
DROP POLICY IF EXISTS p_applications_read ON public.project_applications;
CREATE POLICY p_applications_read ON public.project_applications FOR SELECT TO authenticated USING (
  applicant_id = auth.uid() OR EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid())
);
DROP POLICY IF EXISTS p_applications_insert ON public.project_applications;
CREATE POLICY p_applications_insert ON public.project_applications FOR INSERT TO authenticated WITH CHECK (applicant_id = auth.uid());
DROP POLICY IF EXISTS p_applications_owner_update ON public.project_applications;
CREATE POLICY p_applications_owner_update ON public.project_applications FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = auth.uid())
);
DROP POLICY IF EXISTS p_applications_applicant_delete ON public.project_applications;
CREATE POLICY p_applications_applicant_delete ON public.project_applications FOR DELETE TO authenticated USING (applicant_id = auth.uid());

-- 服务与需求
DROP POLICY IF EXISTS p_services_read ON public.services;
CREATE POLICY p_services_read ON public.services FOR SELECT TO anon, authenticated USING (status = 'approved' AND deleted_at IS NULL);
DROP POLICY IF EXISTS p_services_owner_read ON public.services;
CREATE POLICY p_services_owner_read ON public.services FOR SELECT TO authenticated USING (provider_id = auth.uid());
DROP POLICY IF EXISTS p_services_owner_insert ON public.services;
CREATE POLICY p_services_owner_insert ON public.services FOR INSERT TO authenticated WITH CHECK (provider_id = auth.uid());
DROP POLICY IF EXISTS p_services_owner_write ON public.services;
CREATE POLICY p_services_owner_write ON public.services FOR UPDATE TO authenticated USING (provider_id = auth.uid()) WITH CHECK (provider_id = auth.uid());
DROP POLICY IF EXISTS p_services_owner_delete ON public.services;
CREATE POLICY p_services_owner_delete ON public.services FOR DELETE TO authenticated USING (provider_id = auth.uid());
DROP POLICY IF EXISTS p_requests_read ON public.market_requests;
CREATE POLICY p_requests_read ON public.market_requests FOR SELECT TO anon, authenticated USING (status = 'approved' AND deleted_at IS NULL);
DROP POLICY IF EXISTS p_requests_owner_read ON public.market_requests;
CREATE POLICY p_requests_owner_read ON public.market_requests FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS p_requests_owner_insert ON public.market_requests;
CREATE POLICY p_requests_owner_insert ON public.market_requests FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS p_requests_owner_write ON public.market_requests;
CREATE POLICY p_requests_owner_write ON public.market_requests FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS p_requests_owner_delete ON public.market_requests;
CREATE POLICY p_requests_owner_delete ON public.market_requests FOR DELETE TO authenticated USING (user_id = auth.uid());

-- 通知：仅本人读写，禁止客户端插入（由服务端 RPC/触发器写入）
DROP POLICY IF EXISTS p_notifications_read ON public.notifications;
CREATE POLICY p_notifications_read ON public.notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
DROP POLICY IF EXISTS p_notifications_update ON public.notifications;
CREATE POLICY p_notifications_update ON public.notifications FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- 举报：仅本人可读、可提交，禁止本人修改处理结果
DROP POLICY IF EXISTS p_reports_read ON public.reports;
CREATE POLICY p_reports_read ON public.reports FOR SELECT TO authenticated USING (reporter_id = auth.uid());
DROP POLICY IF EXISTS p_reports_insert ON public.reports;
CREATE POLICY p_reports_insert ON public.reports FOR INSERT TO authenticated WITH CHECK (reporter_id = auth.uid());

-- 审计日志：仅管理员可读，任何人不可通过客户端写入
DROP POLICY IF EXISTS p_audit_read ON public.audit_logs;
CREATE POLICY p_audit_read ON public.audit_logs FOR SELECT TO authenticated USING (public.is_admin());
REVOKE INSERT, UPDATE, DELETE ON public.audit_logs FROM authenticated, anon;

-- AI 对话与消息：严格按用户隔离
DROP POLICY IF EXISTS p_conversations_all ON public.ai_conversations;
CREATE POLICY p_conversations_all ON public.ai_conversations FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS p_messages_all ON public.ai_messages;
CREATE POLICY p_messages_all ON public.ai_messages FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.ai_conversations c WHERE c.id = conversation_id AND c.user_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.ai_conversations c WHERE c.id = conversation_id AND c.user_id = auth.uid())
);
DROP POLICY IF EXISTS p_ai_usage_read ON public.ai_usage_logs;
CREATE POLICY p_ai_usage_read ON public.ai_usage_logs FOR SELECT TO authenticated USING (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 7. Storage Bucket 与策略（头像 / 帖子图片 / 产品素材）
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES
  ('avatars', 'avatars', true, 2097152),
  ('post-images', 'post-images', true, 5242880),
  ('product-assets', 'product-assets', true, 5242880)
ON CONFLICT (id) DO NOTHING;

DO $$ DECLARE b text; BEGIN
  FOR b IN SELECT unnest(ARRAY['avatars','post-images','product-assets']) LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', 'p_' || b || '_read');
    EXECUTE format('CREATE POLICY %I ON storage.objects FOR SELECT TO public USING (bucket_id = %L)', 'p_' || b || '_read', b);
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', 'p_' || b || '_upload');
    EXECUTE format('CREATE POLICY %I ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = %L AND (storage.foldername(name))[1] = auth.uid()::text)', 'p_' || b || '_upload', b);
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', 'p_' || b || '_update');
    EXECUTE format('CREATE POLICY %I ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = %L AND (storage.foldername(name))[1] = auth.uid()::text)', 'p_' || b || '_update', b);
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', 'p_' || b || '_delete');
    EXECUTE format('CREATE POLICY %I ON storage.objects FOR DELETE TO authenticated USING (bucket_id = %L AND (storage.foldername(name))[1] = auth.uid()::text)', 'p_' || b || '_delete', b);
  END LOOP;
END $$;

-- 回滚提示：本文件为增量幂等 Migration；如需回滚，请按相同结构编写 DOWN Migration，
-- 依次 DROP TRIGGER / DROP POLICY / DROP TABLE / DROP TYPE，并在生产环境先备份数据。
