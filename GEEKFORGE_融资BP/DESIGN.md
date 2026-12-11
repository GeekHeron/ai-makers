# GEEKFORGE 融资 BP · 设计约定

> **数据口径更新（2026-11-30）**：逐页生成时以当天核验结果替换 11-24 旧快照——公开接口 `posts=32 / tools=36 / products=1 / projects=1 / opportunities=2 / profiles=22`（其中 20 个为测试账号，真实用户 2）；仓库 `npm test` 为 92 项通过。P2 / P6 使用新口径并标注日期与来源；P6 不把 profiles 22 作为真实用户数。迁移文件已定义 34 张表，但生产未必全量执行，因此页面不写死表数量。

## 全局视觉约定

### ① 画布与安全区
- 画布 1280×720；页面 padding 60px；内容区 1160×600（x 60–1220，y 60–660）。
- 页眉区 y=60–110（内页标题 + 右上 Logo ≤64×42）；标题下方 1px 贯通线固定在 y=126。
- 正文区 y=150–650；页脚 y=670，仅放页码与数据来源，14px。
- 封面 / 结尾可全出血；内页不越安全区。

### ② 配色方案
- 底色：#0B1020（深墨蓝，全篇主背景）。
- 表面：#121A2E（分区底，仅用于必要分组，单页 ≤3 块）。
- 主色：#3B73F0（电蓝，编号 / 主视觉 / 强调线）。
- 辅色：#8B5CF6（紫，仅用于关键节点与结尾收束，控制在 10% 内）。
- 中性文字：#F8FAFC / #94A3B8；细线 #24304A。
- 语义色：已验证 #34D399；待办 / 风险 #F59E0B。
- 禁止大面积蓝紫渐变铺底；深底 + 小面积双色点光。

### ③ 字体系统
- 中文：Microsoft YaHei / 黑体；西文：Arial。
- 封面主标 60px；页面主标 36px；卡片小标 22px；正文 18px；注释 / 来源 14px；巨型数字 72px。
- 行高：正文 1.5，卡片标题 1.25，主标题 1.15；同页样式 ≤4 种。

### ④ 视觉母题
- 主标题下 1px 贯通细线；右上角透明底机械仙鹤 Logo；页脚右下页码。
- 装饰仅用 1px 细线、小圆点与编号，无多余图标堆叠。

### ⑤ 配图清单
| 文件 | 用途 | 生成方式 | 真实内容 | 使用页 | 核对 |
|---|---|---|---|---|---|
| assets/logo.png | 品牌标识 | material | 蓝紫渐变机械仙鹤，透明底 | 1、2–14、15 | 已核对 |
| assets/cover_bg.png | 封面 / 结尾背景 | ImageGen + 裁切 | 深墨蓝抽象电路纹理，无文字人物 | 1、15 | 已核对 |
| 其余页 | 结构化图示 | SVG / Box | 流程、时间轴、矩阵，不冒充实景 | 4、5、7、10、11、12 | — |

## 逐页设计

### P1 封面
- title: GEEKFORGE 融资计划
- type: cover；role: hero；rhythm: peak
- layout: 全出血背景图 + 左上主标 + 右上 Logo + 底部汇报信息
- visual: cover_bg.png 全屏 + logo.png 右上 72×48
- density: 字数约 70 / 图片 2 张 / 留白约 55%
- anti_pattern: 禁止居中堆字；禁止把 Logo 放大当主视觉；禁止页脚
- description: 一句话定位「面向中国市场的 AI 创业生态社区」，标注项目站点、日期与团队信息待补充。

### P2 投资摘要
- title: 一句话说清 GEEKFORGE
- type: content；role: hero；rhythm: peak
- layout: 左侧主张大字 + 右侧 4 条编号证据（非卡片）
- visual: 巨字主张 + 编号 01–04
- density: 字数约 180 / 图片 0 / 留白约 30%
- anti_pattern: 禁止四等分卡片；禁止无证据形容词
- description: 主张为「把 AI 工具、创业者、项目与交易放进一个可审计的社区」；证据为 8 大模块、26 张表、61 项测试、线上可访问。

### P3 行业痛点
- title: AI 创业不是缺工具，而是缺可信闭环
- type: content；role: supporting；rhythm: valley
- layout: 左侧巨型问句 + 右侧纵向四条痛点，细线分隔
- visual: 文字主导 + 1px 分隔线
- density: 字数约 220 / 图片 0 / 留白约 25%
- anti_pattern: 禁止四栏卡片；禁止空泛行业口号
- description: 信息分散、身份与内容不可信、供需只能邮件撮合、AI 工具无法沉淀为交易与复购。

### P4 解决方案总览
- title: 一个社区，四层闭环
- type: content；role: supporting；rhythm: valley
- layout: 横向流程图（内容→工具→撮合→交易/AI），节点用 Box + 文字独立
- visual: 结构化流程箭头
- density: 字数约 190 / 图片 0 / 留白约 25%
- anti_pattern: 禁止文字烤进图形；禁止节点不等高
- description: 内容建立信任，工具形成入口，项目/市场完成撮合，支付与 AI 助手沉淀交易与留存。

### P5 产品能力矩阵
- title: 八大模块已交付，不是静态原型
- type: content；role: supporting；rhythm: valley
- layout: 三层纵向分层（信任层 / 交易层 / 智能与治理层），左侧层名，右侧模块列表
- visual: 分层结构线 + 编号
- density: 字数约 260 / 图片 0 / 留白约 20%
- anti_pattern: 禁止 2×2 网格；禁止把未实现能力写成已上线
- description: 账户、社区、工具、产品、项目、市场、AI 助手、管理后台与支付闭环的真实交付状态，明确区分已上线与待配置。

### P6 冷启动进展
- title: 可核验的冷启动基线
- type: content；role: hero；rhythm: peak
- layout: 顶部 4 个巨型数字 + 下方判断句 + 底部口径说明
- visual: 巨型数字 31 / 36 / 1 / 61
- density: 字数约 150 / 图片 0 / 留白约 35%
- anti_pattern: 禁止把冷启动数据说成市场验证；禁止数字与解读同行挤压
- description: 31 篇已审核文章、36 个 AI 工具、1 个产品、61 项测试；判断是「有内容供给与质量门禁，但用户与交易尚未验证」。

### P7 技术壁垒
- title: 可信数据，是社区交易的前提
- type: content；role: supporting；rhythm: valley
- layout: 左侧架构示意（浏览器→API→RLS/审计→Supabase）+ 右侧四条安全机制
- visual: SVG 分层架构 + 文字独立
- density: 字数约 240 / 图片 0 / 留白约 22%
- anti_pattern: 禁止把技术清单写成自我表扬；禁止架构图文字烤进图片
- description: 26 张表全表 RLS、计数函数权限回收、审核状态守卫、service_role 密钥隔离、审计日志与通知。

### P8 商业模式
- title: 变现路径：先抽佣，再增值
- type: content；role: supporting；rhythm: valley
- layout: 左侧 5% 大数字 + 右侧三条收入线（已实现 / 规划）状态标注
- visual: 巨型数字 + 状态色标签
- density: 字数约 230 / 图片 0 / 留白约 25%
- anti_pattern: 禁止编造 ARPU / GMV；禁止把规划写成收入
- description: 服务交易 5% 平台服务费已写入代码；工具/产品付费曝光、AI 配额与认证会员为规划；当前无真实交易收入。

### P9 市场与竞品
- title: 不抢单一入口，做可成交的创业生态
- type: content；role: supporting；rhythm: valley
- layout: 对比表（对比轴 × 内容社区 / 工具导航 / 接单平台 / GEEKFORGE）
- visual: 表格，GEEKFORGE 列高亮
- density: 字数约 260 / 图片 0 / 留白约 18%
- anti_pattern: 禁止无出处的市场规模数字；禁止「更优/领先」空词
- description: 按交易闭环、信任与审计、AI 内建、本地支付四个轴对比品类；市场规模标注「待补充第三方数据」。

### P10 增长策略
- title: 从内容供给到交易转化
- type: content；role: supporting；rhythm: valley
- layout: 横向漏斗四阶段（获取→激活→信任→成交），每阶段一条具体动作
- visual: 结构化漏斗 + 阶段编号
- density: 字数约 220 / 图片 0 / 留白约 25%
- anti_pattern: 禁止只讲渠道不讲转化；禁止全等宽卡片
- description: SEO 与内容导入已启动；邀请、认证、线索与交易激励为下一阶段，均标注规划状态。

### P11 里程碑
- title: 已完成 MVP，下一步是交易与合规
- type: content；role: supporting；rhythm: valley
- layout: 时间轴（已完成 / 进行中 / 规划），节点错落
- visual: 时间轴 + 节点
- density: 字数约 250 / 图片 0 / 留白约 20%
- anti_pattern: 禁止把规划节点画成已完成；禁止平均分配节点
- description: MVP 1–9 阶段完成、域名与 HTTPS 上线；0003/0004 迁移、商户凭据、备案为进行中；撮合 IM、AI 配额与数据运营为规划。

### P12 融资需求
- title: 融资用于把闭环跑通，而非堆功能
- type: content；role: hero；rhythm: peak
- layout: 左侧金额占位大字 + 右侧资金用途四条（规划比例）
- visual: 占位符「___」+ 四条比例条
- density: 字数约 190 / 图片 0 / 留白约 30%
- anti_pattern: 禁止编造估值与融资金额；禁止比例条无口径
- description: 融资 100 万人民币、**投前估值** 1000 万、种子轮（用户 2026-11-30 确认投前口径，对应投后约 1100 万、本轮稀释约 9.09%）。建议分配为产品与安全 35%、冷启动 30%、合规运营 20%、储备 15%，均标注规划假设。

### P13 团队与治理
- title: 团队信息待补充，治理机制已就位
- type: content；role: supporting；rhythm: valley
- layout: 左侧角色缺口清单 + 右侧已有治理机制
- visual: 双栏非等宽（左 40% / 右 60%）
- density: 字数约 200 / 图片 0 / 留白约 28%
- anti_pattern: 禁止虚构成员姓名与履历；禁止写成完整团队
- description: 公开资料仅显示开发者品牌 GEEKHERON；创始团队、履历与股权结构待补充；已有角色权限、审计与敏感操作护栏。

### P14 风险与合规
- title: 先把风险讲清楚，再谈增长
- type: content；role: supporting；rhythm: valley
- layout: 风险清单（左）→ 缓解动作（右）的对应关系，不用卡片墙
- visual: 两列对应箭头
- density: 字数约 280 / 图片 0 / 留白约 18%
- anti_pattern: 禁止弱化阻断项；禁止把未执行迁移写成已解决
- description: 迁移未执行、支付未真实验证、ICP/公安备案与 AI 合规待评估、AI 成本无硬配额、无 E2E 与监控；逐条给出上线前动作。

### P15 结尾
- title: 让每一个 AI 创业者，都有可信的起点
- type: ending；role: hero；rhythm: peak
- layout: 全出血背景 + 居中偏左愿景 + 右下 Logo 与联系方式
- visual: cover_bg.png + logo.png
- density: 字数约 60 / 图片 2 张 / 留白约 60%
- anti_pattern: 禁止堆叠行动项；禁止页脚页码
- description: 愿景一句话、站点与邮箱，Logo 位置与封面一致形成首尾呼应。
