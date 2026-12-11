# GEEKFORGE 商业化差距评估

> 评估日期：2026-11-24。范围：通读 `src/`、`supabase/`、`tests/`、`docs/`、部署配置，并访问线上 `https://geekforge.space` 核验实际状态。
> 本文只做诊断，不修改代码。行号基于评估时的仓库版本。

## 一、结论

GEEKFORGE 已经不是「静态 Demo」：**账户、社区、工具、产品、项目、市场、AI 助手、管理后台八大模块都有真实代码、真实数据库表和真实 API**，RLS 全表覆盖，质量门禁（类型检查 / lint / 46 项单测 / build / 冒烟）完整，线上 `/api/v1/health` 返回 `supabaseConfigured: true`。

但距离「真正商业化」仍有三层断层：

| 维度 | 判断 | 说明 |
|---|---|---|
| 工程完成度 | 高（约 80%，主观评估） | 8 个模块骨架、API 规范、权限与审核设计、CI 都在 |
| 数据可信度 | **修复已交付，待执行迁移** | P0-1/P0-2 已写入 `0003_harden_functions_and_moderation.sql`；执行前线上仍不安全 |
| 商业闭环 | **支付代码已交付，待上线验证** | 订单/回调/退款/发票记录已实现；站内 IM、认证、增长与数据运营仍缺 |
| 上线合规 | **不合格** | 无 ICP/公安备案，条款政策为模板，AI 与支付场景未覆盖 |
| 线上真实内容 | **接近 0** | 社区/工具/市场查询均为空，首页却展示写死的示例数字 |

一句话：**它可以作为「邀请内测的产品原型」继续跑，但不能作为「公开收费运营的平台」上线。** 商业化前必须先修数据可信度，再补交易闭环与合规。

---

## 二、线上现状核验（2026-11-24）

| 检查项 | 结果 |
|---|---|
| `https://geekforge.space` | 可访问，品牌已切换为 GEEKFORGE |
| `/api/v1/health` | `{"status":"ok","supabaseConfigured":true}` |
| `/community` | 「没有找到匹配的帖子」 |
| `/tools` | 「没有找到匹配的工具」 |
| `/market` | 「没有找到匹配的内容」 |
| 首页 | 展示「12,800+ 讨论 / 2,480+ 工具 / 860+ 产品」「实时更新」及若干示例项目、示例人物，**无「示例数据」标识** |
| `supabase/seed.sql` | 只有 categories / tool_categories / tags 字典，没有业务内容种子 |

含义：生产库是空的；首页数字和内容来自 `src/lib/data/seed.ts` 的本地样例（`src/components/home/hero.tsx:120-131` 为硬编码机会看板），而 `src/components/home/*` 全文没有「示例数据」提示。这会让首批真实用户把演示内容误判为平台真实交易与社区活跃度，是商业信誉风险，而不只是产品瑕疵。

---

## 三、P0：商业化阻断项（必须先解决）

### 1. 计数可被任意篡改（安全 / 数据可信）

- 证据：`supabase/migrations/0001_initial_schema.sql:398-433`、`0002_product_comments.sql:26-30` 定义了 `adjust_post_like_count`、`adjust_bookmark_count`、`adjust_product_vote_count`、`adjust_tool_favorite_count`、`refresh_tool_rating`、`adjust_applicant_count` 等 `SECURITY DEFINER` 函数；两个迁移文件**没有任何 `REVOKE EXECUTE`**。
- Supabase/Postgres 默认把函数 EXECUTE 授予 PUBLIC，因此登录用户（甚至 anon，取决于项目设置）可直接调用 RPC 把点赞、评分、申请数改成任意值，进而操纵热门排序和「社会证明」。
- 修复方向：`REVOKE EXECUTE ON FUNCTION ... FROM PUBLIC, anon, authenticated;`，仅保留触发器/service_role 内部调用；把计数维护收进触发器并用 `SECURITY DEFINER` + 固定 `search_path`，对外部 RPC 做显式白名单；补一条越权调用测试。
- **修复进度（2026-11-24）：已交付** `supabase/migrations/0003_harden_functions_and_moderation.sql`，撤销 27 个内部函数的客户端 `EXECUTE`，并撤销未来函数的默认客户端权限。迁移文件末尾附 `has_function_privilege` 验证 SQL。**必须在 Supabase 执行该迁移后线上才生效。**

### 2. 「过审后改内容重新审核」实际失效（审核体系被绕过）

- 代码意图：`docs/ARCHITECTURE.md:59,62,65` 与 `src/app/api/v1/posts/[id]/route.ts:104`、`products/[id]/route.ts:105`、`projects/[id]/route.ts:90`、`services/[id]/route.ts:88`、`requests/[id]/route.ts:88` 都声称改动后经 service_role 重置为 `pending`。
- 实际冲突：`0001_initial_schema.sql:508-518` 的 `enforce_moderation_status()` 在 UPDATE 时若 `NEW.status <> OLD.status` 且 `NOT public.is_admin()`，会把 status 强制改回 `OLD.status`；`is_admin()`（`:28-35`）依赖 `auth.uid()`，而 service_role JWT 没有 `sub`，`auth.uid()` 为 NULL。
- 后果：管理员/用户编辑已发布内容后，状态被静默改回 `approved`，**内容直接生效且不经复审**——先发合规内容过审、再改成违规内容是典型绕过路径。
- 修复方向：在触发器里显式识别 `service_role` 声明（如读取 `request.jwt.claims` 的 role）作为受信任的管理路径；或者所有审核状态变更改走「带管理员会话的客户端」而非 service_role；补 E2E：过审 → 编辑 → 队列出现待审 → 管理后台通过。
- **修复进度（2026-11-24）：已交付** `0003` 迁移中的新版 `enforce_moderation_status()`：读取 `request.jwt.claims` 的 `role`，`service_role` 直接放行，普通用户仍受原守卫约束。迁移文件附事务内验证 SQL（用已过审内容模拟重置为 `pending`）。**同样需要执行迁移才生效。**

### 3. 支付与交易闭环完全缺失

- `0001_initial_schema.sql:63-339` 的 25 张表与 `0002` 只有内容/用户/通知/审计/AI 用量，**没有任何 orders / payments / invoices / subscriptions / refunds / payout / webhook_events 表**。
- 价格只是文本：`0001:205` services.price、`0001:232` requests.budget、`0001:259` products.price_info；`src/types/index.ts:176` 的 `PricingType` 只是工具标签。
- `src/components/market/market-detail-view.tsx:70` 明示「不提供资金托管、在线支付或交易担保」；`:66` 的「联系发布方」是固定 `mailto:geekjianfeng@gmail.com`，不是发布者联系方式。
- 这意味着：**没有收入入口、不能收款、不能分账、不能退款、不能开票、无法对账**。若目标是「平台抽佣 + 服务交易」，这是最大的产品缺口。
- 最小补齐：微信支付/支付宝（或 Stripe，视目标市场）商户账号 → `orders/order_items/payment_events/refunds/invoices` → 服务端下单与签名 → 幂等 webhook → 退款与对账 → 平台佣金台账 → 定价页与购买按钮。资金托管/合同若暂不做，必须在条款与 UI 中持续明示。
- **修复进度（2026-11-24）：代码与数据模型已交付** 微信支付 V3 Native 支付闭环：`0004_payments.sql` 建订单/事件/退款/发票表与 RLS；`src/lib/payments/` 实现服务端签名、回调验签解密、Mock 适配器；`/checkout/[id]` 扫码结算、`/dashboard/orders` 订单与发票申请、`/admin/orders` 退款对账、`/pricing` 费率说明；`PLATFORM_FEE_BPS` 默认 5%。**仍需商户凭据 + 执行迁移 + 真实小额支付验证后才具备收款能力**；自动分账、税局电子发票与履约担保仍属后续阶段。

### 4. AI 助手：功能有，但成本无上限、线上不可用

- `src/app/api/v1/ai/chat/route.ts:35-42` 仅 20 次/分（用户）+ 60 次/分（IP）；`src/lib/ai/client.ts:73` 单次 2048 tokens；`0001:330-339` 的 `ai_usage_logs` 只记录不限制。
- `.env.local` 只有 Supabase 与 SITE_URL 四个键，`AI_BASE_URL` / `AI_API_KEY` 全部未配置 → 线上 `/assistant` 实际处于「待配置」状态，但 `src/app/terms/page.tsx:18` 已写 AI 免责声明，文实不符。
- 修复方向：按用户/按月 token 预算 + 硬配额 + 超额提示/付费解锁；用量统计加入成本估算与告警；API key 由部署平台密钥管理注入，不留在工作区明文文件里。

### 5. 合规与法律文本不足以支撑收费运营

- `src/app/terms/page.tsx:10-20` 只有 5 段；`src/app/privacy/page.tsx:10-22` 只有 6 段，无版本号、生效日期、第三方共享清单、留存期限、撤回同意、未成年人条款、投诉渠道（仅 Gmail）。`privacy/page.tsx:22` 自己写明备案与生成式 AI 合规「将进一步评估」。
- `src/components/layout/site-footer.tsx:81-84` 无 ICP / 公安备案号；`vercel.json:4` 为 hkg1，`.space` 域名 + 单 IP 自托管（`docs/DEPLOYMENT.md:128`）。
- 一旦面向中国大陆公开收费，需要：ICP 备案、隐私政策与个人信息处理规则落地、支付场景条款、发票与消费者权益、生成式 AI 服务备案/标识要求评估、数据出境评估（Supabase 区域在 `aws-0-ap-northeast-1`，见 `docs/DEPLOYMENT.md:35`）。
- 这不是「加一段文字」能解决的，需要法务与备案流程并行启动。

---

## 四、P1：上线前必须补强（否则撑不住真实用户）

### 安全与稳定性

| 缺口 | 证据 | 建议 |
|---|---|---|
| 限流仅单机内存、IP 头可伪造 | `src/lib/api/rate-limit.ts:6-11,27-31`（`Map` + 直接信任 `x-forwarded-for`） | 换 Redis/Upstash 或数据库计数，取可信客户端 IP，关键写接口加验证码/风控 |
| Storage 三个桶全部公开 | `0001_initial_schema.sql:768-784` | 改私有桶 + 签名 URL；补 MIME 与大小/配额校验 |
| 错误信息外泄 | `src/app/api/v1/ai/chat/route.ts:241`、`posts/route.ts:30,67,84` 直接返回 `error.message` | 统一对外错误码，详细错误只进服务端日志 |
| 通知只写表，不投递 | `src/lib/data/notifications.ts:25-43`，无通知 API/邮件/WebPush | 至少补邮件摘要与站内未读提醒；`/dashboard/notifications` 仍是 ComingSoon |
| 无监控/告警/错误追踪 | `src/app/api/v1/health/route.ts:6-12` 只回静态 ok；`package.json` 无 Sentry 等 | 接 Sentry/日志平台，健康检查覆盖 DB、Storage、AI 上游，配置告警 |
| 无 E2E 测试 | `tests/*.test.ts` 全是纯函数单测；`package.json` 无 Playwright | 至少覆盖注册→发帖→审核→互动、下单→支付→退款、越权与计数 RPC 攻击 |
| 无备份与恢复演练 | `docs/DEPLOYMENT.md:196-199` 回滚仅文字描述 | 开 PITR、定期备份、定义 RTO/RPO 并演练一次恢复 |

### 产品与运营

| 缺口 | 证据 | 建议 |
|---|---|---|
| 供需撮合无法真正转化 | `market-detail-view.tsx:66` 固定公共邮箱；无 message/lead 表 | 站内私信或线索表单 + 发布者真实联系方式（按认证/付费解锁）+ 线索状态与履约跟踪 |
| 信任体系薄弱 | `0001:70` 只有 `is_verified` 且超管手切；`profile-form.tsx:104-124` 无实名/企业资质 | 自助实名/企业认证、资质附件、认证标识、评价与纠纷仲裁 |
| 用户举报入口缺失 | 后台 `components/admin/report-manager.tsx:44` 有处理端，但无用户提交 API/入口 | 内容详情页加举报按钮 + 举报 API + 敏感词/图片初审 |
| 首页数字不真实 | `hero.tsx:120-131` 硬编码「实时合作线索」；`components/home/*` 无示例标识 | 接真实统计；冷启动期直接显示真实数字，或显著标注「演示数据」 |
| 增长机制为零 | 无邀请/推荐/分享/埋点；`sitemap.ts:15-21` 只含 seed 数据 | UGC 入 sitemap、邀请码、分享卡片、注册→激活→发布→成交漏斗埋点 |
| 数据运营缺失 | `admin/[[...section]]/page.tsx:9,31` 的 analytics 显示「尚未开放」 | 补留存、转化、GMV、付费转化、内容审核 SLA 看板 |
| 移动端与首页交互 | `hero.tsx:115` 看板在 lg 以下隐藏；README:30 首页点赞收藏仅本地态 | 商业市场与项目卡片在移动端也要可转化；首页互动接真实 API |

---

## 五、P2：工程与运维补齐

- **CI/CD**：`.github/workflows/ci.yml:14-59` 只做质量门禁，没有 deploy 阶段；`docs/DEPLOYMENT.md:130-137` 靠人工 PM2 重启。需要与环境隔离的自动发布、迁移执行与回滚。
- **安全头**：`vercel.json:5-13` 仅 `/api/*` 的 nosniff 与 Referrer-Policy；无 CSP/HSTS/X-Frame-Options/Permissions-Policy；`next.config.ts` 没有 `headers()`。
- **性能**：`next.config.ts` 无 revalidate/ISR/图片缓存策略；`vercel.json` 单区域；首页与列表页在真实 UGC 增长后需要分页缓存与 CDN 规则。
- **站点分析**：无 GA/百度统计/Plausible，也无 Cookie 同意横幅；后台统计是业务数据而非访问分析。
- **许可证**：仓库根目录无 LICENSE，`package.json:4` 无 license 字段；依赖全用 `^` 浮动版本，无 Dependabot / `npm audit` 门禁。
- **文档一致性**：`docs/DEPLOYMENT.md:72` 写仓库 `GeekHeron/AI-Markers`，需与实际仓库核对；Docker 示例 `:96` 用旧 `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `:102` 用 `SERVICE_ROLE_KEY`，与推荐的新版变量命名混用。
- **密钥卫生**：`.env.local` 含真实 Supabase 项目 URL 与服务端 secret key（本文不输出值）。虽被 `.gitignore` / `.dockerignore` 排除，仍建议生产改由平台环境变量/密钥管理注入，并轮换已在本机明文存在过的密钥。

---

## 六、最小商业化路径（按依赖排序）

1. **先让数据可信**：RPC 授权 + 审核回退的代码修复已交付（`0003` 迁移），待执行迁移并按验证 SQL 确认；剩余：把首页假数字改成真实/明示，补数据库级 E2E 回归。
2. **补齐合规底线**：ICP/公安备案启动；重写条款与隐私政策（版本、生效日期、第三方、留存、AI、支付、未成年人、投诉渠道）；关掉或明示未上线的 AI 能力。
3. **做一条能收钱的链路**：微信支付 V3 Native 的下单 → 回调 → 订单状态 → 退款 → 发票记录与对账已交付；剩余：执行 `0004` 迁移、配置商户凭据、完成真实小额支付/退款验证。验证通过后再扩展到更多品类。
4. **让撮合能成交**：站内 IM/线索表单 + 发布者真实联系方式 + 实名/企业认证 + 用户举报入口 + 邮件通知。
5. **控制成本与风险**：AI 月度配额与付费解锁、Redis 限流、私有 Storage、Sentry/告警、PITR 备份与恢复演练、E2E 关键路径。
6. **再谈增长**：UGC sitemap、邀请推荐、访问埋点与转化漏斗、admin analytics、移动端转化优化。

**建议的上线门槛**：第 1、2 步是「公开运营」门槛；第 3 步完成前不要宣传收费；第 5 步完成前不要开放公域注册与 AI 免费额度。

---

## 七、后续修复记录与仍未做的事

### 已交付（2026-11-24，P0-1 / P0-2）

- 新增 `supabase/migrations/0003_harden_functions_and_moderation.sql`：撤销 27 个内部 `SECURITY DEFINER` 函数的客户端 `EXECUTE`，撤销未来函数默认客户端权限，并修复 `enforce_moderation_status()` 的 `service_role` 信任路径。
- 新增 `tests/migration-security.test.ts`（4 项静态回归），测试总数 46 → 50；typecheck、lint、生产构建全部通过。
- 同步更新 `README.md`、`docs/ARCHITECTURE.md`、`docs/DEPLOYMENT.md` 与本文档的迁移和执行验证说明。
- **支付闭环代码已交付**（P0-3）：`0004_payments.sql` + `src/lib/payments/` + 结算/订单/发票/退款/后台页面与 `/pricing`；测试总数 61；同样需要执行迁移并配置商户凭据。
- **尚未在线上生效**：`0003`/`0004` 迁移未在 Supabase 生产库执行；执行与验证步骤见 `docs/DEPLOYMENT.md` 第 2 节和迁移文件末尾。

### 仍未做

- 未登录生产后台、未执行写操作；线上判断基于公开页面与健康检查接口。
- 未做数据库级 E2E、渗透测试和负载测试；安全结论来自代码静态审计与线上公开行为观察，正式上线前应做一次独立安全测试。
- P0-3 支付闭环的代码与迁移已交付（见上文），但商户凭据、迁移执行与真实小额验证尚未完成；P0-4（AI 配额）、P0-5（合规）及 P1/P2 各项尚未实施。
