# GEEKFORGE 架构与实施计划

## 1. 技术选型

| 层 | 技术 | 约束 |
|---|---|---|
| 前端 | Next.js 15 App Router、React 19、TypeScript strict、Tailwind CSS 3、lucide-react | PC 优先，响应式；服务端组件优先 |
| 后端 | Next.js Route Handlers `/api/v1/*` | 敏感逻辑全部在服务端 |
| 数据 | Supabase PostgreSQL / Auth / Storage / Realtime | RLS + Migration |
| AI | OpenAI 兼容协议，服务端环境变量 | Key 不进 `NEXT_PUBLIC_` |
| 支付 | 微信支付 V3 Native + 支付宝当面付扫码 + 服务端签名/回调验签 + Mock 适配器 | 三类渠道统一 `PaymentProvider` 接口；私钥仅服务端；回调幂等；按订单原渠道退款 |
| 校验 | Zod | 统一入参校验 |
| 部署 | Vercel（兼容 Node 平台） | 环境变量分环境管理 |

## 2. 目录结构

```
src/app/(页面路由) / api/v1(接口)
src/components/{layout,ui,home,modules,auth,search,community,tools,products,dashboard,users}
src/lib/{supabase,api,auth,validations,ai,data}
src/types
supabase/migrations + seed.sql
docs
```

## 3. 数据库设计

29 张表覆盖用户、社区、工具、产品、项目、市场、系统、AI、支付九大域（基础 24 张 + `product_comments` + 4 张支付表）。主键 UUID；外键约束；`created_at/updated_at`；状态枚举；`deleted_at` 软删除；统计字段由 SECURITY DEFINER 触发器维护；全表 RLS；Migration 幂等（0001 初始 + 0002 产品评论 + 0003 函数权限与审核守卫加固 + 0004 支付表）。

权限要点：

- `profiles.role/is_banned/is_verified` 列级授权 + 触发器保护。
- 审核状态字段只能由管理员变更，普通用户提交强制 `pending`。
- 用户无法直接写点赞/浏览/收藏等统计字段。
- AI 对话与消息按 `user_id` 隔离；审计日志普通用户不可写。
- 内部计数/触发器函数为 `SECURITY DEFINER`，`0003` 已撤销客户端 `EXECUTE`；RLS 策略依赖的 `is_admin()` 保留可调用性。
- Storage 按 UID 目录隔离上传。

## 4. API 规范

统一前缀 `/api/v1/`；成功 `{success:true,data,message}`；失败 `{success:false,error:{code,message}}`；统一鉴权、Zod 校验、分页/搜索/排序、限流与审计。

## 5. MVP 顺序

1. 基础工程 ✅
2. 首页 ✅
3. 账户系统 ✅（认证回调、用户 API、个人中心、资料编辑、头像上传、用户主页与关注）
4. 社区系统 ✅（帖子 CRUD、Markdown 编辑/渲染、评论树、点赞/收藏、分类标签搜索分页、审核流、通知与审计）
5. 工具与产品 ✅（工具导航/提交/评价/收藏、产品发布/详情/点赞/评论、图片上传、独立 SEO、审核流与通知审计）
6. 项目合作与商业市场 ✅（项目发布/合作申请与处理、服务与需求双视图、发布编辑、个人中心项目与申请管理）
7. AI 助手 ✅（多轮对话/SSE 流式输出、服务端 OpenAI 兼容客户端、会话管理、上下文裁剪、双层限流、用量记录与统计）
8. 后台管理 ✅（仪表盘统计、六类内容审核与作者通知、用户角色/封禁管理、举报处理、审计日志）
9. 测试与部署 ✅（Vitest 单元测试 67 项、GitHub Actions 质量门禁、Vercel/容器部署配置与上线清单）
10. 支付闭环（商业化第一阶段）✅（订单/回调/退款/发票记录、微信 V3 Native + Mock、费率配置与后台对账）

## 6. 关键假设

1. 未提供 Supabase 凭证时，首页、社区、工具与产品使用示例数据运行，并在页面显著标注；配置后切换真实数据，写入操作始终要求登录与配置。
2. Tailwind 3 / Next.js 15 稳定版，避免升级破坏。
3. 第一阶段市场仅做信息展示与需求撮合，不含支付与资金托管。
4. AI 模型使用 OpenAI 兼容接口，地址/Key/模型名由服务端环境变量配置。
5. 社区内容改动（标题/正文/封面/分类）会重新进入审核队列，避免"先过审再改内容"绕过审核；标签关联由服务端同步。`0003` 已让 `enforce_moderation_status()` 识别 `service_role` 为受信任路径，因此服务端用 secret key 重置 `pending` 不会再被触发器静默改回 `approved`；普通用户仍强制走审核。
6. 通知与审计日志必须经 service_role 在服务端写入，未配置该密钥时静默跳过，不影响主业务。
7. Markdown 使用自研 React 节点渲染（非 dangerouslySetInnerHTML），仅允许 http(s)/相对路径/锚点/mailto 协议，规避 XSS。
8. 工具/产品评价或发布内容变更后，已通过审核的条目会经 service_role 重置为 `pending` 重新审核；产品评论表由增量 Migration 0002 补齐，计数由触发器维护。
9. 图片上传走 Supabase Storage（product-assets Bucket，5MB 限制，UID 目录隔离）；工具/产品详情页按 slug 生成独立 Title/Description/OG 与 canonical，可被搜索引擎收录。
10. 项目合作申请按 (project_id, applicant_id) 唯一约束防重复，申请人可撤回；仅项目负责人可查看/处理申请，处理结果经 service_role 写入通知；applicant_count 由数据库触发器维护，客户端不可写。
11. 项目/服务/需求内容变更（标题、描述等）经 service_role 重置为 `pending` 重新审核；商业市场的在线支付能力见下一条，平台仍不提供合同与履约担保。
12. AI 助手：API Key/Base URL/模型名仅存服务端环境变量，浏览器不接触；对话经 SSE 流式返回，前端按 data 事件增量渲染；历史上下文按最近 20 条 + 12000 字符预算裁剪，用户最新消息 guaranteed 保留；用户消息在调用前先持久化，失败也保留完整历史；ai_usage_logs 无客户端 INSERT 权限，仅经 service_role 写入；用户级 20 次/分钟 + IP 级 60 次/分钟双层限流；会话与消息 RLS 按 user_id 严格隔离，跨用户访问返回 404。
13. 管理后台：统一守卫 `lib/api/admin-guard.ts` 校验 moderator/admin（用户变更额外要求 super admin），页面级守卫 `lib/admin-page.ts` 做前端重定向；所有敏感写操作（审核状态、用户 role/is_banned/is_verified、举报处理）经 service_role 绕过 RLS 与列级授权，并写审计日志；审核结果经 service_role 写 author 通知；超级管理员不能降低自己角色或封禁自己，防止后台锁死；audit_logs 客户端只读，仅管理员可见；后台统计与操作在未配置 service_role 时返回 503。
14. 测试与部署：Vitest（node 环境 + `@/` 别名解析）对纯逻辑做单元测试（API 响应/限流、Zod 校验边界、示例数据过滤排序分页、工具函数、支付费率与 Mock 回调），不依赖真实 Supabase；GitHub Actions 在 push/PR 时执行 typecheck → lint → test → build → 生产服务冒烟；部署支持 Vercel（vercel.json，hkg1 区域）与 Docker（node:22-alpine 多阶段镜像），完整流程见 docs/DEPLOYMENT.md。
15. 支付闭环：仅 `services.price_cents` 非空的服务支持在线下单；微信支付 V3 Native 与支付宝当面付扫码都实现统一 `PaymentProvider` 接口（下单/查单/退款/回调解析），服务商由 `PAYMENT_PROVIDER` 指定或按凭据齐全度自动选择（微信优先）；微信回调用平台证书验签 + APIv3 密钥 AES-GCM 解密，支付宝回调用支付宝公钥做 RSA2 验签并以「交易号:状态」构造幂等键，`(provider,event_id)` 唯一约束保证幂等；退款按订单记录的渠道发起，切换配置不会串渠道；订单/退款/发票表客户端只读自己的记录，写操作全部经 service_role；费率默认 5%（`PLATFORM_FEE_BPS`），自动分账、税局电子发票与履约担保不在本期范围；真实渠道凭据均未配置时走 Mock，不产生真实资金流。
