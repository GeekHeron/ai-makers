# GEEKFORGE · 创客空间

面向中国市场的 AI 创业生态社区。技术栈：Next.js 15 App Router + TypeScript strict + Tailwind CSS + Supabase + Lucide React。

## 一、当前交付范围（第一 + 三 + 四 + 五 + 六 + 七 + 八阶段：基础工程、首页、账户系统、社区系统、工具与产品、项目合作与商业市场、AI 助手、管理后台）

已完成：

1. Next.js 15.5.29 工程、TypeScript 严格模式、Tailwind 主题、统一目录结构。
2. Supabase 客户端封装（浏览器 / 服务端 / Admin 三种实例）、会话刷新 middleware。
3. 完整数据库 Migration（24 张表、索引、RLS、触发器、Storage 策略）与字典数据 Seed。
4. 统一 API 响应结构、统一错误处理、Zod 校验、内存限流与健康检查接口。
5. 可运行首页：导航栏、Hero 搜索、六大模块入口、热门工具、最新产品、社区动态、创业项目、商业需求、页脚、移动端适配。
6. 全站搜索页、模块列表页与详情页；SEO：独立 Title/Description、Open Graph、canonical、robots.txt、sitemap.xml。
7. **账户系统**：登录/注册/找回密码/重置密码、`/auth/callback` 邮箱验证与密码重置回调、登录跳转 `next` 参数。
8. **用户 API**：`GET/PATCH /api/v1/users/me`、`GET /api/v1/users/[id]`、`POST/DELETE /api/v1/users/[id]/follow`，含真实资料统计与服务端鉴权。
9. **个人中心**：`/dashboard` 概览与真实统计、`/dashboard/profile` 资料编辑与头像上传、`/dashboard/settings` 修改密码与会话管理，统一侧边栏布局与登录守卫。
10. **用户主页**：`/u/[username]` 公开资料、内容列表、真实关注按钮；顶部导航同步真实头像与昵称。
11. **社区系统**：真实帖子列表（搜索/分类/标签/排序/分页）、详情页、Markdown 渲染与编辑器、发布/编辑、评论、点赞、收藏、审核流、通知与审计；`/dashboard/posts`、`/dashboard/favorites` 读取真实数据。
12. **AI 工具导航**：真实工具列表（搜索/分类/价格/排序/分页）、工具详情（五星评价、评价列表、收藏、官网跳转）、`/tools/submit` 工具提交与审核队列。
13. **AI 产品发布**：真实产品列表（搜索/分类/排序/分页）、产品详情（封面、Logo、Markdown 介绍、官网/视频、点赞、评论树、独立 SEO）、`/products/create` 与 `/products/[slug]/edit` 图文视频发布编辑；`/dashboard/products` 读取真实数据。
14. 新增增量 Migration `0002_product_comments.sql`（产品评论表 + RLS + 计数触发器）。
15. 未配置 Supabase 时，账户/社区/工具/产品写入页面显示明确的"待配置"提示；列表与详情回退示例数据且在页面显著标注，不冒充已上线功能。
16. **项目合作与商业市场（第六阶段）**：真实创业项目列表（阶段/行业筛选、搜索、排序、分页）、项目详情与合作申请（提交/撤回/接受/拒绝 + 通知）、项目发布与编辑；商业市场服务与需求双视图（分类/搜索/分页）、服务/需求详情、发布与编辑；个人中心「我的项目」「合作申请」读取真实数据并支持状态处理。
17. **AI 助手（第七阶段）**：`/assistant` 多轮对话（SSE 流式输出、Markdown 渲染、快捷提示词、会话新建/切换/删除、可中止生成）；服务端封装 OpenAI 兼容协议，API Key 仅存服务端；按 user_id 严格隔离的会话与消息持久化、历史上下文裁剪、双层限流、用量记录与 `/dashboard/ai-usage` 统计。
18. **管理后台（第八阶段）**：`/admin` 仪表盘与统计概览；帖子/工具/产品/项目/服务/需求六类内容审核（通过/拒绝/下架 + 作者通知）；用户管理（角色/认证/封禁，仅超级管理员且禁止自我降权）；举报处理；审计日志只读查询。所有后台接口服务端校验 moderator/admin 角色，敏感写操作经 service_role 并写入审计。
19. **支付闭环（商业化第一阶段）**：服务发布者可设机器可读的在线支付价格（元），买家在详情页扫码下单；支持微信支付 V3 Native 与支付宝当面付扫码两条渠道（统一适配器，服务端签名下单、回调验签、事件幂等落库、按订单原渠道退款、订单状态与双方通知）；微信回调 AES-GCM 解密；`orders/payment_events/refunds/invoices` 四张表 + 全表 RLS；买家可取消订单与申请发票信息，管理员可退款并对账；本地可用 Mock 渠道端到端联调。费率由 `PLATFORM_FEE_BPS` 配置（默认 5%），订单记录平台服务费与卖家应收。

尚未实现（已在页面中明确标注，不以静态界面冒充）：

- 首页收藏/点赞目前为本地预览交互，刷新后不保留。
- 后台的 AI 系统管理、系统配置模块（已在后台导航中标注为未开放）。
- 支付目前支持订单、退款与发票**申请信息记录**；自动分账、税务电子发票与履约担保尚未实现，见 `/pricing` 费率说明。

## 二、安装与运行

```bash
# 使用 Node 22
npm install --registry=https://registry.npmmirror.com
cp .env.example .env.local   # 填写你的 Supabase 配置
npm run dev                  # http://localhost:3000
```

未配置 Supabase 时首页仍可运行（使用示例数据），登录表单会给出明确配置提示。

## 三、环境变量

见 `.env.example`。关键约束：

- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` 可公开。
- `SUPABASE_SERVICE_ROLE_KEY`、`AI_API_KEY` 仅在服务端使用，禁止加 `NEXT_PUBLIC_` 前缀。管理后台的内容审核状态变更、用户角色/封禁、审计与通知写入均依赖 `SUPABASE_SERVICE_ROLE_KEY`，未配置时后台接口返回 503。
- AI 助手需配置 `AI_BASE_URL` + `AI_API_KEY`（`AI_MODEL` 默认 `gpt-4o-mini`，`AI_TIMEOUT_MS` 默认 30000）；兼容任何 OpenAI 协议的模型服务，未配置时对话页显示明确提示、API 返回 503。
- 微信支付需 `PAYMENT_PROVIDER=wechat` + `WECHAT_PAY_APPID` / `WECHAT_PAY_MCH_ID` / `WECHAT_PAY_API_V3_KEY` / `WECHAT_PAY_PRIVATE_KEY` / `WECHAT_PAY_MERCHANT_CERT_SERIAL` / `WECHAT_PAY_PLATFORM_CERT`。
- 支付宝当面付需 `PAYMENT_PROVIDER=alipay` + `ALIPAY_APP_ID` / `ALIPAY_PRIVATE_KEY`（应用私钥）/ `ALIPAY_PUBLIC_KEY`（支付宝公钥，用于验签）；可选 `ALIPAY_NOTIFY_URL`、`ALIPAY_GATEWAY`（沙箱）。两种渠道均未配置时自动使用 Mock，**不会产生真实扣款**。生产使用 Mock 需显式 `PAYMENT_ALLOW_MOCK=true`。全部商户私钥、APIv3 密钥与公钥证书仅在服务端读取，严禁加 `NEXT_PUBLIC_` 前缀。
- `PLATFORM_FEE_BPS` 为平台服务费（万分比，默认 500 = 5%）；`WECHAT_PAY_NOTIFY_URL` 未填时使用 `${NEXT_PUBLIC_SITE_URL}/api/v1/payments/notify/wechat`。
- `NEXT_PUBLIC_SITE_URL` 用于 canonical 与 sitemap。

## 四、数据库 Migration

在 Supabase SQL Editor 或 CLI 中依次执行：

```bash
supabase db push   # 或手动依次执行 0001_initial_schema.sql、0002_product_comments.sql、0003_harden_functions_and_moderation.sql、0004_payments.sql、0005_alipay_provider.sql
supabase db reset  # 本地开发环境，随后会自动执行 supabase/seed.sql
```

`0003_harden_functions_and_moderation.sql` 为安全加固迁移：撤销内部计数/触发器函数对 `anon`、`authenticated`、`PUBLIC` 的 `EXECUTE` 权限（阻断直接 RPC 篡改统计），并让 `enforce_moderation_status()` 识别可信的 `service_role`，使「编辑已发布内容后重置为 pending 重新审核」真正生效。文件末尾附有可在 Supabase SQL Editor 执行的验证语句。

Migration 为幂等设计：类型使用 `DO ... EXCEPTION WHEN duplicate_object`，表/索引使用 `IF NOT EXISTS`，策略使用 `DROP POLICY IF EXISTS` 后重建。生产环境请先备份，再按相同结构编写 DOWN Migration。

关键安全设计：

- `profiles.role / is_banned / is_verified` 通过列级授权 + 触发器保护，普通用户无法修改。
- 帖子/工具/产品/项目/服务的 `status` 由触发器强制：普通用户提交一律 `pending`，状态变更仅管理员可操作。
- `view_count / like_count / vote_count / favorite_count` 等统计字段从 `authenticated` 撤销 UPDATE 权限，由 SECURITY DEFINER 触发器维护。
- AI 对话与消息按 `user_id` 严格隔离；审计日志普通用户不可写。
- 内部计数与触发器函数为 `SECURITY DEFINER`，`0003` 已撤销客户端 `EXECUTE`，仅可由触发器或 `service_role` 调用；RLS 依赖的 `is_admin()` 保留可调用性。
- 审核状态守卫区分普通用户与 `service_role`：普通用户提交/改动强制 `pending`，服务端密钥可把过审内容重置为 `pending` 进入复审。
- 支付表全表 RLS：客户端仅能读取与自己相关的订单，写操作全部经服务端；回调用 `(provider,event_id)` 唯一约束做幂等，商户私钥与 APIv3 密钥不进浏览器。
- Storage 三个 Bucket 均要求文件名首层目录为用户 UID。

## 五、页面路径

公共：`/`、`/community`、`/community/[id]`、`/community/create`、`/community/[id]/edit`、`/tools`、`/tools/[slug]`、`/tools/submit`、`/products`、`/products/[slug]`、`/products/[slug]/edit`、`/products/create`、`/projects`、`/projects/[id]`、`/projects/[id]/edit`、`/projects/create`、`/market`、`/market/[id]`、`/market/[id]/edit`、`/market/create`、`/requests`、`/requests/create`、`/checkout/[id]`、`/pricing`、`/search`、`/about`、`/terms`、`/privacy`

账户：`/login`、`/register`、`/forgot-password`、`/reset-password`、`/auth/callback`

用户中心：`/dashboard`、`/dashboard/profile`、`/dashboard/settings`、`/dashboard/posts`、`/dashboard/products`、`/dashboard/projects`、`/dashboard/applications`、`/dashboard/orders`、`/dashboard/orders/[id]/invoice`、`/dashboard/favorites`、`/dashboard/ai-usage`、`/dashboard/[...]`（其余子页待后续阶段实现）

AI 助手：`/assistant`

公开主页：`/u/[username]`

后台：`/admin`（仪表盘）、`/admin/{posts,tools,products,projects,services,requests}`（六类内容审核）、`/admin/orders`（订单与退款）、`/admin/users`（用户管理，仅超级管理员）、`/admin/reports`（举报处理）、`/admin/audit-logs`（审计日志）、`/admin/[[...section]]`（未开放模块提示）

API：
- `GET /api/v1/health`
- `GET/PATCH /api/v1/users/me`、`GET /api/v1/users/[id]`、`POST/DELETE /api/v1/users/[id]/follow`
- `GET/POST /api/v1/posts`
- `GET/PATCH/DELETE /api/v1/posts/[id]`
- `GET/POST /api/v1/posts/[id]/comments`
- `POST /api/v1/posts/[id]/vote`、`POST /api/v1/posts/[id]/bookmark`
- `GET/POST /api/v1/tools`、`GET /api/v1/tools/[id]`、`GET/POST /api/v1/tools/[id]/reviews`、`POST /api/v1/tools/[id]/favorite`
- `GET/POST /api/v1/products`、`GET/PATCH/DELETE /api/v1/products/[id]`、`GET/POST /api/v1/products/[id]/comments`、`POST /api/v1/products/[id]/vote`
- `GET/POST /api/v1/projects`、`GET/PATCH/DELETE /api/v1/projects/[id]`、`POST/DELETE /api/v1/projects/[id]/apply`（合作申请提交/撤回）、`GET /api/v1/projects/[id]/applications`（负责人查看申请）、`PATCH /api/v1/projects/[id]/applications/[applicationId]`（接受/拒绝）
- `GET/POST /api/v1/services`、`GET/PATCH/DELETE /api/v1/services/[id]`（商业服务）
- `GET/POST /api/v1/requests`、`GET/PATCH/DELETE /api/v1/requests/[id]`（商业需求）
- `POST /api/v1/ai/chat`（SSE 流式对话）、`GET/POST /api/v1/ai/conversations`（会话列表/新建）、`GET/PATCH/DELETE /api/v1/ai/conversations/[id]`（会话详情含消息/重命名/删除）、`GET /api/v1/ai/usage`（用量统计）
- 管理后台（需 moderator/admin 角色）：`GET /api/v1/admin/overview`（统计）、`GET /api/v1/admin/users`（用户列表）、`PATCH /api/v1/admin/users/[id]`（用户变更，仅 super admin）、`GET /api/v1/admin/content?kind=...`（审核队列）、`PATCH /api/v1/admin/content/[kind]/[id]`（审核操作）、`GET /api/v1/admin/reports`、`PATCH /api/v1/admin/reports/[id]`、`GET /api/v1/admin/audit-logs`、`GET /api/v1/admin/orders`（订单对账）
- 支付：`GET/POST /api/v1/payments/orders`（我的订单/扫码下单）、`GET/DELETE /api/v1/payments/orders/[id]`（订单详情/取消）、`POST /api/v1/payments/orders/[id]/invoice`（发票申请）、`POST /api/v1/payments/orders/[id]/refund`（管理员退款，按订单原渠道）、`POST /api/v1/payments/notify/wechat`（微信 V3 回调）、`POST /api/v1/payments/notify/alipay`（支付宝 RSA2 回调）、`POST /api/v1/payments/notify/mock`（本地联调确认）

## 六、测试

```bash
npm test                # 单元测试（Vitest，67 项，含迁移安全、支付配置与支付宝 RSA2 签名/验签）
npm run test:watch      # 监听模式
npm run test:coverage   # 覆盖率
npm run typecheck       # TypeScript 严格类型检查
npm run lint            # ESLint
npm run build           # 生产构建
```

单元测试覆盖统一 API 响应与限流、各模块 Zod 校验（含边界与非法值）、示例数据过滤/分页/排序，测试文件位于 `tests/`。CI（`.github/workflows/ci.yml`）在 push/PR 时自动执行安装 → 类型检查 → lint → 测试 → 构建 → 冒烟测试。

部署见 [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)（环境变量、数据库迁移、管理员初始化、Vercel/容器部署与上线检查清单）。冷启动项目介绍见 [`docs/COLD_START_INTRO.md`](docs/COLD_START_INTRO.md)。

浏览器验证清单：

1. 首页 Hero、搜索跳转、六大模块卡片悬停。
2. 社区动态三个 Tab 切换；工具收藏、产品点赞的反馈提示。
3. 移动端菜单展开/收起、移动端搜索。
4. `/search?q=智能体` 关键词高亮与类型筛选。
5. `/api/v1/health` 返回统一结构 JSON。
6. 未登录访问 `/dashboard` 跳转到 `/login?next=...`；未配置 Supabase 时显示"账户系统待配置"。
7. 配置 Supabase 后：注册 → 邮箱验证 → 登录 → 编辑资料 → 上传头像 → 访问 `/u/用户名` → 关注其他用户。
8. `/api/v1/users/me` 未登录返回 401；未配置时返回 503；参数非法返回 400；用户名重复返回 409。
9. `/community` 切换最新/热门/精华、分类与标签筛选、搜索与分页；未配置时确认页面顶部有"示例数据"提示。
10. `/community/p1` 检查 Markdown 标题/列表/代码块/加粗渲染、评论树、点赞与收藏按钮状态。
11. 配置 Supabase 后发帖 → 审核状态提示 → 管理员在后台批准 → 公开可见 → 评论/点赞/收藏 → 作者收到通知 → 编辑后重新进入审核队列。
12. 社区 API 未配置返回 503；未登录写入返回 401；重复投票为切换语义；非作者编辑/删除返回 403。
13. `/tools` 切换最新/热门/评分、分类与价格筛选、搜索与分页；`/tools/chatgpt` 检查五星评分、评价列表、收藏与官网入口，未配置时有"示例数据"提示。
14. `/products` 切换最新/热门/精选、分类筛选、搜索与分页；`/products/voiceflow-cn` 检查 Markdown 介绍、点赞、评论树与独立 SEO 元信息。
15. 配置 Supabase 后：提交工具/产品 → 审核通过后公开可见 → 工具评价/收藏、产品点赞/评论 → 作者收到通知；编辑已发布内容会重新进入审核队列。
16. 工具/产品 API 未配置返回统一 503；非作者编辑/删除产品返回 403；评价按 (工具,用户) 唯一约束采用 upsert。
17. `/projects` 切换阶段/行业筛选、搜索与排序；未配置时顶部有"示例数据"提示；`/projects/[id]` 检查项目描述、合作角色、发起人与申请交互入口。
18. 配置 Supabase 后：发布项目 → 审核通过后公开可见 → 其他用户提交合作申请 → 负责人在项目详情或 `/dashboard/applications` 接受/拒绝 → 申请人收到通知；编辑已发布项目会重新进入审核队列。
19. 项目 API 未配置返回 503；不能申请自己的项目；重复申请返回 409；非负责人不能查看/处理申请（403）。
20. `/market` 在「AI 服务」「商业需求」双视图间切换、分类与搜索；`/requests` 只展示需求；`/market/[id]` 检查价格、发布方、详情与联系入口，未配置时有"示例数据"提示。
21. 配置 Supabase 后：发布服务/需求 → 审核通过后公开可见 → 编辑已发布内容重新审核；服务/需求 API 未配置返回 503；非发布者编辑/删除返回 403。
22. 未登录访问 `/assistant` 显示"登录后开始对话"；已登录但未配置 AI 模型时显示"AI 服务待配置"；配置后发送问题可见逐字流式输出、Markdown 渲染、会话出现在侧栏。
23. 新建对话 → 连续多轮提问 → 切换会话历史正确 → 删除会话后不再出现；生成中点击停止可中止流式输出；`/dashboard/ai-usage` 统计随调用更新。
24. 配置 Supabase 但未配置 AI 时 `POST /api/v1/ai/chat` 返回 503 `AI_NOT_CONFIGURED`；未登录返回 401；限流返回 429；跨用户访问他人会话返回 404。
25. 未登录访问 `/admin` 跳转登录；普通用户访问跳转首页；以 moderator/admin 账号登录后可进入后台，概览显示真实统计（需 service_role），六类审核队列可切换状态筛选。
26. 后台审核内容：待审条目通过/拒绝/下架后从队列移除，作者收到 `review_result` 通知，审计日志出现 `admin.content.review` 记录；用户管理仅 super admin 可见，超级管理员不能降低自己角色或封禁自己；举报处理后状态更新且记入审计。
27. 后台 API 未登录返回 401、非管理员返回 403、非 super admin 调用用户变更返回 403、未配置 service_role 返回 503。

## 七、常见问题

- **npm 安装很慢**：使用国内镜像 `--registry=https://registry.npmmirror.com`。
- **登录提示未配置 Supabase**：复制 `.env.example` 为 `.env.local` 并填入真实 URL 与 Anon Key；邮箱验证需在 Supabase Auth 设置中把站点 URL 配为本地或线上域名。
- **验证邮件后没有跳转登录态**：确认 `Site URL` 与 `Redirect URLs` 包含 `/auth/callback`；回调路由会交换 code 并写入会话 Cookie。
- **头像上传失败**：确认已执行 Migration 创建 `avatars` Bucket，且文件小于 2MB、类型为图片；路径首层必须是当前用户 UID。
- **RLS 导致查询为空**：新发布内容默认 `pending`，需管理员审核后公开可见；本地可用 service_role 在服务端处理。
- **社区列表为空**：先检查 `posts.status` 是否为 `approved`；作者自己可在详情页看到待审核内容，其他用户不可见。
- **评论提交提示"该帖子当前不允许评论"**：目标帖子必须已通过审核且未删除；这是数据库触发器的强制约束。
- **编辑帖子后内容消失**：编辑标题或正文会重新进入审核队列，属预期安全设计；管理员批准后恢复公开。
- **首页点赞/收藏刷新后丢失**：首页仍是第一阶段本地预览交互；社区详情页的点赞/收藏已接入数据库持久化。
- **项目/市场列表为空**：新发布内容默认 `pending`，需管理员审核后公开可见；可用 service_role 在服务端处理审核。
- **合作申请重复提交返回 409**：(project_id, applicant_id) 有唯一约束，同一用户对同一项目只能申请一次，撤回后可重新申请。
- **编辑已发布项目/服务/需求后从列表消失**：内容变更会经 service_role 重置为 `pending` 重新审核，属预期安全设计。
- **AI 助手提示"服务待配置"**：在 `.env.local` 填写 `AI_BASE_URL` 与 `AI_API_KEY`（可选 `AI_MODEL` / `AI_TIMEOUT_MS`），重启服务生效；任何 OpenAI 兼容接口均可，密钥严禁加 `NEXT_PUBLIC_` 前缀。
- **AI 对话没有逐字效果**：确认部署平台支持 SSE 流式响应；响应头已设置 `X-Accel-Buffering: no`，若经过 Nginx 等反代需关闭 `proxy_buffering`。
- **用量统计 Token 为 0**：取决于上游模型接口是否在流中返回 usage 信息；不影响对话功能与调用次数统计。
- **无法进入管理后台**：后台要求 `profiles.role` 为 `moderator` 或 `admin`；普通用户访问会被重定向到首页。数据库无管理员种子账号，需先注册一个账号，再用 service_role 在 Supabase 后台把该用户 `role` 更新为 `admin`。
- **后台统计/操作返回 503**：管理后台的所有写操作与大部分查询依赖 `SUPABASE_SERVICE_ROLE_KEY`；请在 `.env.local` 配置该服务端密钥并重启服务。
- **本机构建被文件系统代理拦截**：执行 `NODE_OPTIONS= npm run build`（启动同理）；测试与类型检查同理可用 `NODE_OPTIONS= npm test` / `NODE_OPTIONS= npm run typecheck`。
- **Windows 下 node_modules/.bin 软链失效**：在 Git Bash 中直接调用脚本入口，例如 `NODE_OPTIONS= node node_modules/vitest/vitest.mjs run`、`NODE_OPTIONS= node node_modules/typescript/bin/tsc --noEmit`。
