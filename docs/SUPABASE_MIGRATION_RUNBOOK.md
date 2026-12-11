# Supabase 迁移执行手册（0003–0011）

> 代码已上线且对每个迁移做了兼容回退：未执行迁移不会导致页面报错，但新字段能力会显示空态或「待补充」。
> 执行前请在 Supabase 控制台做一次数据库备份（推荐使用 PITR 或导出当前数据）。

## 执行原则

1. 严格按下面顺序执行，不要跳号。
2. 每条迁移单独执行；执行后立刻跑对应验证 SQL，确认结果符合预期再继续下一条。
3. 全部文件都在 `supabase/migrations/` 目录，直接复制文件全文到 Supabase SQL Editor 执行。
4. 0003 会撤销内部函数的客户端执行权限，是安全加固的关键步骤；执行后若前端互动异常，先核对验证 SQL。

---

## 批次 A：历史待办（安全、支付、管理员、支付宝）

### 1. `0003_harden_functions_and_moderation.sql`
目的：撤销内部 SECURITY DEFINER 函数的客户端执行权限，修复「过审后编辑内容被触发器静默改回 approved」。

验证：
```sql
SELECT has_function_privilege('anon', 'public.adjust_post_like_count(integer,uuid)', 'execute');          -- 期望 false
SELECT has_function_privilege('authenticated', 'public.refresh_tool_rating(uuid)', 'execute');           -- 期望 false
SELECT has_function_privilege('service_role', 'public.adjust_post_like_count(integer,uuid)', 'execute'); -- 期望 true
SELECT has_function_privilege('authenticated', 'public.is_admin()', 'execute');                          -- 期望 true（RLS 依赖）
```
审核回退验证（用真实过审内容 id 替换，事务内执行后应回到 pending）：
```sql
BEGIN;
SET LOCAL request.jwt.claims = '{"role":"service_role"}';
UPDATE public.posts SET status = 'pending' WHERE id = '<post-uuid>' RETURNING status;
ROLLBACK;
```

### 2. `0004_payments.sql`
目的：支付订单、事件、退款、发票表与 RLS；服务价格字段；通知类型扩展。

验证：
```sql
SELECT column_name FROM information_schema.columns WHERE table_name='payment_orders' ORDER BY ordinal_position;
SELECT has_table_privilege('authenticated','public.payment_orders','INSERT'); -- 期望 false
SELECT has_table_privilege('authenticated','public.payment_orders','SELECT'); -- 期望 true
```

### 3. `0005_admin_user_updates.sql`
目的：超级管理员修改角色/认证/封禁状态的受控 RPC。

验证：
```sql
SELECT p.proname, p.prosecdef
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname='public' AND p.proname='admin_update_user';
-- 期望 prosecdef = true
```

### 4. `0006_alipay_provider.sql`
目的：支付渠道 CHECK 增加 alipay。

验证：
```sql
SELECT conname, pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid = 'public.payment_orders'::regclass AND conname = 'payment_orders_provider_check';
-- 期望包含 wechat / alipay / mock
```

---

## 批次 B：本次功能升级

### 5. `0007_tools_catalog_upgrade.sql`
新增：工具分类层级、标签、适用场景、优缺点、教程、编辑精选。

验证：
```sql
SELECT column_name FROM information_schema.columns
WHERE table_schema='public' AND table_name='ai_tools'
  AND column_name IN ('tags','use_cases','pros','cons','tutorial','editor_pick')
UNION ALL
SELECT 'parent_id' WHERE EXISTS (
  SELECT 1 FROM information_schema.columns
  WHERE table_schema='public' AND table_name='tool_categories' AND column_name='parent_id'
);
```

### 6. `0008_products_launch_upgrade.sql`
新增：产品截图、核心功能、场景、收藏数与收藏/更新日志表。

验证：
```sql
SELECT column_name FROM information_schema.columns
WHERE table_schema='public' AND table_name='products'
  AND column_name IN ('screenshots','features','use_cases','favorite_count');
SELECT tablename FROM pg_tables WHERE schemaname='public'
  AND tablename IN ('product_favorites','product_updates');
```

### 7. `0009_business_matching.sql`
新增：技术要求、合作/完成状态、联系人表、服务商申请表。

验证：
```sql
SELECT column_name FROM information_schema.columns WHERE table_schema='public'
  AND table_name IN ('projects','market_requests')
  AND column_name IN ('tech_requirements','collaboration_status','project_duration','completion_status');
SELECT tablename FROM pg_tables WHERE schemaname='public'
  AND tablename IN ('user_contacts','market_request_applications');
```

### 8. `0010_user_skills.sql`
新增：用户技能标签。

验证：
```sql
SELECT column_name, data_type FROM information_schema.columns
WHERE table_schema='public' AND table_name='profiles' AND column_name='skills';
```

### 9. `0011_commerce_readiness.sql`
新增：会员层级、创作者标记、推荐位字段（默认关闭，无付费墙）。

验证：
```sql
SELECT column_name, column_default FROM information_schema.columns
WHERE table_schema='public' AND column_name IN
('membership_tier','is_featured_creator','is_promoted','promotion_note');
```

---

## 执行后检查

1. 打开 `https://geekforge.space/api/v1/health`，确认 200。
2. 首页、工具详情、产品详情、项目详情、需求详情、个人主页、通知中心各打开一次。
3. 用两个账号实测：点赞 → 作者收到通知；关注 → 对方收到通知；申请项目/需求 → 发起人收到申请，接受后联系方式接口可访问。
4. 后台审核一条待审内容，确认状态按预期变化、不会被触发器静默改回 approved。

## 回滚备注

- 0003：可按文件末尾说明重新 GRANT 权限并用 0001 的旧函数定义替换。
- 0004：文件末尾有 DROP TABLE / DROP COLUMN / 恢复枚举的回滚语句。
- 0007–0011 均为 ADD COLUMN / CREATE TABLE，可逆操作是 DROP COLUMN / DROP TABLE；**执行前备份，回滚前也备份**。
