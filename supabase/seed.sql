-- 初始化基础字典数据（幂等）
INSERT INTO public.categories (name, slug, sort_order) VALUES
  ('AI 创业', 'ai-startup', 1),
  ('AI 技术', 'ai-tech', 2),
  ('AI 工具分享', 'ai-tools', 3),
  ('产品开发', 'product-dev', 4),
  ('商业变现', 'monetization', 5),
  ('独立开发', 'indie-hacker', 6),
  ('创业经验', 'experience', 7),
  ('行业资讯', 'news', 8),
  ('问题求助', 'help', 9),
  ('项目展示', 'showcase', 10)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.tool_categories (name, slug, sort_order) VALUES
  ('AI 写作', 'writing', 1),
  ('AI 绘画', 'image', 2),
  ('AI 视频', 'video', 3),
  ('AI 音频', 'audio', 4),
  ('AI 编程', 'coding', 5),
  ('AI 办公', 'office', 6),
  ('AI 搜索', 'search', 7),
  ('AI 助手', 'assistant', 8),
  ('AI 营销', 'marketing', 9),
  ('AI 自动化', 'automation', 10),
  ('AI 数据分析', 'data', 11),
  ('AI 智能体', 'agent', 12)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.tags (name, slug) VALUES
  ('RAG', 'rag'),
  ('智能体', 'agent'),
  ('独立开发', 'indie'),
  ('变现', 'monetization'),
  ('效率工具', 'productivity')
ON CONFLICT (slug) DO NOTHING;
