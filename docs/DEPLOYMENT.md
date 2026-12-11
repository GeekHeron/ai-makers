# GEEKFORGE 部署指南

本文档覆盖生产环境部署的完整流程：环境变量、数据库迁移、管理员初始化、平台部署与上线检查清单。

## 1. 环境变量

复制 `.env.example` 为 `.env.local`（本地）或在部署平台配置同名变量：

| 变量 | 必需 | 说明 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | 是 | Supabase 项目 URL（公开） |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 二选一 | **推荐**：新版 Publishable key（`sb_publishable_...`），公开 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 二选一 | 旧版 anon key（`eyJ...` JWT），兼容至 2026 年底 |
| `SUPABASE_SECRET_KEY` | 后台二选一 | **推荐**：新版 Secret key（`sb_secret_...`），服务端专用 |
| `SUPABASE_SERVICE_ROLE_KEY` | 后台二选一 | 旧版 service_role key（`eyJ...` JWT），兼容至 2026 年底 |
| `AI_BASE_URL` | AI 助手必需 | OpenAI 兼容接口地址，如 `https://api.openai.com/v1` |
| `AI_API_KEY` | AI 助手必需 | 模型密钥，仅服务端 |
| `AI_MODEL` | 否 | 默认 `gpt-4o-mini` |
| `AI_TIMEOUT_MS` | 否 | 默认 30000 |
| `PAYMENT_PROVIDER` | 支付必需 | `wechat` / `alipay` / `mock`；不填时按凭据齐全度自动选择（微信优先，其次支付宝），都缺则 Mock（不产生真实扣款） |
| `PLATFORM_FEE_BPS` | 否 | 平台服务费，万分比，默认 `500`（5%） |
| `WECHAT_PAY_APPID` | 微信必需 | 微信支付 AppID |
| `WECHAT_PAY_MCH_ID` | 微信必需 | 商户号 |
| `WECHAT_PAY_API_V3_KEY` | 微信必需 | APIv3 密钥（32 字节） |
| `WECHAT_PAY_PRIVATE_KEY` | 微信必需 | 商户 API 私钥 PEM；可用 `\n` 表示换行 |
| `WECHAT_PAY_MERCHANT_CERT_SERIAL` | 微信必需 | 商户证书序列号，用于请求签名头 |
| `WECHAT_PAY_PLATFORM_CERT` | 微信必需 | 微信支付平台证书 PEM，用于回调验签 |
| `WECHAT_PAY_NOTIFY_URL` | 否 | 回调地址，默认 `${NEXT_PUBLIC_SITE_URL}/api/v1/payments/notify/wechat` |
| `ALIPAY_APP_ID` | 支付宝必需 | 支付宝开放平台应用 AppID |
| `ALIPAY_PRIVATE_KEY` | 支付宝必需 | 应用私钥 PEM（RSA2），可用 `\n` 表示换行 |
| `ALIPAY_PUBLIC_KEY` | 支付宝必需 | 支付宝公钥 PEM（验签用，非应用公钥） |
| `ALIPAY_NOTIFY_URL` | 否 | 回调地址，默认 `${NEXT_PUBLIC_SITE_URL}/api/v1/payments/notify/alipay` |
| `ALIPAY_GATEWAY` | 否 | 沙箱联调可填 `https://openapi-sandbox.dl.alipaydev.com/gateway.do` |
| `ALIPAY_VERIFY_RESPONSE` | 否 | 默认验签网关响应；联调可设 `false` 临时关闭，生产不建议 |
| `PAYMENT_ALLOW_MOCK` | 否 | 生产环境如需 Mock 联调才设为 `true`，默认拒绝 |
| `NEXT_PUBLIC_SITE_URL` | 是 | 站点完整地址，用于 canonical / sitemap / 邮件回调 |

**密钥选取规则**（Dashboard → Settings → API Keys）：

| 代码用途 | 用哪个 key | 填到哪个变量 |
|---|---|---|
| 浏览器、注册登录、读取公开数据 | Publishable key（旧 anon） | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`（旧 `NEXT_PUBLIC_SUPABASE_ANON_KEY`） |
| 服务端后台：审核、用户角色、通知、审计 | Secret key（旧 service_role） | `SUPABASE_SECRET_KEY`（旧 `SUPABASE_SERVICE_ROLE_KEY`） |

**不要填 JWT Secret**：Dashboard → Settings → API → JWT Settings 中的 `JWT Secret` 用于签名用户登录 JWT，不是调用 Supabase API 的密钥，填到这里会导致所有请求鉴权失败。代码同时兼容新旧两套命名；两套都填时优先使用新版变量。

> 严禁给 `SUPABASE_SERVICE_ROLE_KEY`、`AI_API_KEY` 加 `NEXT_PUBLIC_` 前缀。

> **关键**：`NEXT_PUBLIC_*` 变量会在**构建时**被内联进前端 bundle，运行时通过 `docker run -e` 传入无效。务必在构建阶段设置（见下文 `--build-arg` 或 Vercel 的构建环境变量）。`SUPABASE_SECRET_KEY`、`AI_API_KEY` 及全部 `WECHAT_PAY_*` 变量只在服务端读取，不要加 `NEXT_PUBLIC_` 前缀。

> **微信支付回调**：商户平台需配置 `WECHAT_PAY_NOTIFY_URL`（或默认地址），回调必须公网可达且返回 `success`；签名验证使用 `WECHAT_PAY_PLATFORM_CERT`，请求签名使用 `WECHAT_PAY_PRIVATE_KEY` + `WECHAT_PAY_MERCHANT_CERT_SERIAL`，两者不可混用。密钥轮换后需同步更新环境变量。

> **支付宝回调**：开放平台需签约「当面付」（扫码支付）产品并配置 `ALIPAY_NOTIFY_URL`（或默认地址），回调公网可达且必须返回 `success` 七字；下单用 `alipay.trade.precreate` 生成二维码（有效期 30 分钟），查单 `alipay.trade.query`、退款 `alipay.trade.refund`。请求用应用私钥 RSA2 签名，回调与响应用**支付宝公钥**验签——注意区分「应用公钥」与「支付宝公钥」。金额在网关侧以元传输，代码内部仍以分存储。订单按创建时的渠道退款，切换 `PAYMENT_PROVIDER` 不影响历史订单。

> **数据库连接**：Supabase 免费层的 `db.<ref>.supabase.co:5432` 通常是 IPv6-only，在国内网络环境可能无法直连。执行 Migration 可改用 Connection Pooler（支持 IPv4）：host `<region>.pooler.supabase.com`、port `6543`、user `postgres.<project-ref>`。区域需与项目一致（可在 Supabase Dashboard 的连接信息中查看），本项目实测为 `aws-0-ap-northeast-1`。

未配置 Supabase 时站点仍可构建和运行（列表/详情使用示例数据并显著标注），但所有写入功能不可用；未配置 service_role 时管理后台接口返回 503；未配置 AI 时 `/assistant` 显示待配置提示。

## 2. 数据库迁移

1. 创建 Supabase 项目，在 SQL Editor 依次执行：
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_product_comments.sql`
   - `supabase/migrations/0003_harden_functions_and_moderation.sql`（安全加固：撤销内部函数客户端 EXECUTE；修复审核回退）
   - `supabase/migrations/0004_payments.sql`（订单/事件幂等/退款/发票表与 RLS）
   - `supabase/migrations/0005_alipay_provider.sql`（放宽订单 provider 约束以支持支付宝；未执行时支付宝下单会失败）
   - `supabase/seed.sql`（字典数据；建议执行，否则分类下拉为空）

   > 已修复：`0001` 中 `is_admin()` / `is_super_admin()` 原为 `LANGUAGE sql`，在 `profiles` 表创建前解析会报 `relation "public.profiles" does not exist`。现已改为 `LANGUAGE plpgsql`（延迟解析），全新数据库可顺利执行。
   >
   > 已修复：所有 PostgREST 联表查询已显式指定外键名（如 `author:profiles!posts_author_id_fkey(...)`），避免多跳关系导致 `Could not embed because more than one relationship was found` 错误。
2. Migration 为幂等设计（类型 `DO ... EXCEPTION`、表/索引 `IF NOT EXISTS`、策略重建），重复执行安全；生产环境仍建议先备份。
3. 执行 `0003` 后，按迁移文件末尾的验证 SQL 确认：`anon`/`authenticated` 不能 `EXECUTE` 内部计数函数，`service_role` 可以；`authenticated` 仍可执行 `is_admin()`（RLS 依赖）。同时用一条已过审内容验证「编辑 → pending → 不再被触发器改回 approved」。
4. 在 Supabase Auth → URL Configuration 中把 Site URL 配为 `https://geekforge.space`，Redirect URLs 加上 `https://geekforge.space/auth/callback`。

### 初始化管理员账号

数据库不含管理员种子账号（安全设计）。手动提升：

1. 正常注册一个账号；
2. 在 Supabase SQL Editor 执行（替换邮箱）：

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE id = (SELECT id FROM auth.users WHERE email = 'you@example.com');
```

该账号登录后即可访问 `/admin`。`moderator` 可做内容审核与举报处理，`admin` 额外可管理用户角色与封禁。

## 3. 部署方式

### Vercel（推荐）

1. 注册/登录 [vercel.com](https://vercel.com)，点 **Add New… → Project**。
2. 导入 GitHub 仓库 `GeekHeron/AI-Markers`（若仓库为 Private，需先在 Vercel 的 Git 集成中授权该仓库）。
3. Framework 选 **Next.js**（自动识别），Build Command / Output Directory 保持默认，Node.js 版本设为 **22**。
4. 展开 **Environment Variables**，按第 1 节表格逐条添加：

   | 变量名 | 值 |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://bwenznawivpmrfmimtma.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 你的 `sb_publishable_...` |
   | `SUPABASE_SECRET_KEY` | 你的 `sb_secret_...` |
   | `NEXT_PUBLIC_SITE_URL` | `https://geekforge.space`（可留空，留空时自动识别 Vercel 域名） |

   > AI 助手相关变量（AI_BASE_URL / AI_API_KEY / AI_MODEL）暂不填则 `/assistant` 显示待配置提示；填入后即可用。所有环境（Production / Preview / Development）建议都勾上。

5. 点 **Deploy**，等待 1-3 分钟。仓库已含 `vercel.json`（区域 hkg1、API 安全头）。
6. 部署完成后访问 `https://geekforge.space/api/v1/health` 验证返回 200 且 `supabaseConfigured: true`；再检查 `/sitemap.xml` 域名是否为 `https://geekforge.space`（`getSiteUrl()` 会自动读取 `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL`）。

> Supabase Auth 回调：在 Supabase Dashboard → Authentication → URL Configuration，把 Site URL 设为 `https://geekforge.space`，Redirect URLs 加上 `https://geekforge.space/auth/callback`，否则邮箱验证/密码重置链接会跳错。

### 自托管 / 容器

```bash
# 构建阶段：NEXT_PUBLIC_* 通过 build arg 固化进产物
docker build -t geekforge \
  --build-arg NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co \
  --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key \
  --build-arg NEXT_PUBLIC_SITE_URL=https://geekforge.space \
  .

# 运行阶段：仅传服务端密钥
docker run -d -p 3000:3000 \
  -e SUPABASE_SERVICE_ROLE_KEY=... \
  -e AI_BASE_URL=... \
  -e AI_API_KEY=... \
  geekforge
```

本机无凭证的验证方式（示例数据模式）：

```bash
docker build -t geekforge:test --build-arg NEXT_PUBLIC_SITE_URL=http://localhost:3200 .
docker run -d --name geekforge-test -p 3200:3000 geekforge:test
curl http://localhost:3200/api/v1/health
curl http://localhost:3200/sitemap.xml   # 域名应为构建时传入的地址
docker rm -f geekforge-test
```

或纯 Node 方式：

```bash
npm ci --registry=https://registry.npmmirror.com
NEXT_PUBLIC_SITE_URL=https://geekforge.space npm run build
NODE_ENV=production npm run start
```

### 当前服务器上线到 geekforge.space

`geekforge.space` 的 A 记录已指向 `43.134.141.23`，该服务器当前 Nginx 反代到本机 Node 服务。上线步骤：

1. 在服务器上拉取/同步最新代码，确认工作目录为项目根目录。
2. 确保 `.env.local` 中 `NEXT_PUBLIC_SITE_URL=https://geekforge.space`，然后重新构建并重启服务（PM2 示例）：

```bash
npm ci --registry=https://registry.npmmirror.com
npm run build
pm2 restart geekforge --update-env
```

3. Nginx 站点配置示例（HTTPS 用 certbot 申请证书）：

```nginx
server {
    listen 443 ssl http2;
    server_name geekforge.space;

    ssl_certificate     /etc/letsencrypt/live/geekforge.space/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/geekforge.space/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_buffering off;   # AI 助手 SSE 流式输出必需
    }
}
```

4. 在 Supabase Dashboard → Authentication → URL Configuration 把 Site URL 设为 `https://geekforge.space`，Redirect URLs 加上 `https://geekforge.space/auth/callback`。
5. 验证：

```bash
curl https://geekforge.space/api/v1/health
curl https://geekforge.space/sitemap.xml | head
```

> 若部署平台位于中国大陆且需要访问 OpenAI 官方接口，请配置可达的兼容 API 端点或使用反向代理；SSE 流式响应需确保反代关闭缓冲（如 Nginx `proxy_buffering off`）。

## 4. CI 质量门禁

`.github/workflows/ci.yml` 在 push / PR 到 main|master 时依次执行：

- `npm ci` 安装依赖
- `npm run typecheck` 类型检查
- `npm run lint` 代码规范
- `npm test` 单元测试（67 项，含迁移安全、支付配置与支付宝 RSA2 签名/验签校验）
- `npm run build` 生产构建
- 生产服务冒烟测试（`/api/v1/health` 与主要页面返回 200）

本地等价命令见 README「测试」小节。

## 5. 上线检查清单

- [ ] 所有环境变量已在生产环境配置，`NEXT_PUBLIC_SITE_URL` 为最终域名
- [ ] 四个 Migration 已执行（含 0003 安全加固与 0004 支付），RLS 全部启用，管理员策略存在
- [ ] 0003 验证通过：客户端无内部函数 EXECUTE 权限；过审内容编辑后确实回到 `pending`
- [ ] Supabase Auth 的 Site URL / Redirect URLs 已配为生产域名
- [ ] Storage 三个 Bucket（avatars / post-images / product-assets）已创建且策略正确
- [ ] 已通过 SQL 手动提升至少一名管理员，并能登录 `/admin`
- [ ] `/api/v1/health` 返回 200
- [ ] 未登录访问 `/dashboard`、`/admin` 正确跳转
- [ ] 发帖 → 后台审核通过 → 前台可见 → 作者收到通知（全链路）
- [ ] AI 助手可流式输出，`/dashboard/ai-usage` 记录调用
- [ ] `robots.txt` / `sitemap.xml` 中域名为生产域名
- [ ] 站点 HTTPS 可访问，无混合内容告警
- [ ] 支付凭据仅配置在服务端；微信支付回调地址已在商户平台配置且可公网访问
- [ ] 用最低金额完成一笔真实支付 → 回调落库 → 订单变 paid → 双方收到通知
- [ ] 验证回调重放不会重复通知（同一 event_id 返回同一结果）
- [ ] 管理员发起一笔小额退款，确认订单退款状态与通知正确

## 6. 回滚

- 应用回滚：重新部署上一个成功版本（Vercel 可一键回滚；容器切换镜像 tag）。
- 数据库回滚：Migration 为增量式，0002 仅新增 `product_comments` 表；如需撤销，先备份数据再删除该表与其触发器。0001 为全量结构，生产回滚需谨慎评估，不建议直接删除表。
