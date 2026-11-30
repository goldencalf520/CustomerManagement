# 客户管理平台 (Customer Management)

基于 **Next.js 15（App Router）+ Neon Postgres** 的客户管理平台，可一键部署到 Vercel。

## 功能

1. **客户列表页面** — 概览所有客户，含状态、收入、成本与净利润汇总。
2. **客户详情** — 查看与编辑单个客户的完整信息。
3. **用户画像** — 客户的实际需求、带来的利润（净）以及消耗的成本。
4. **产品成果链接** — 为客户绑定其产品网站 / URL。
5. **每月收入与支出图表** — 使用 Recharts 展示月度收入、成本与利润趋势，并可逐月增删改。
6. **客户关系链图** — 记录每位客户由谁发展而来（推荐人 / 上线经销商），并以树状图（`/relationships`）展示经销 / 转介绍的层级关系。
7. **数据分析** — 为客户标注来源渠道（视频推广、面对面沟通、客户转介绍、社交媒体等），在 `/analytics` 提供来源分析、成本分析、状态分析三个子 Tab，以环形图、柱状图、折线图与明细表展示获客、成本与客户状态。
8. **Vercel 部署 + Neon 数据库** — 使用 Neon Postgres（`@neondatabase/serverless`）与 Neon 的 Vercel 集成，构建时自动建表。
9. **数据管理** — `/data` 页面支持新建客户、JSON 导出与导入（客户 + 月度收支），导入会按新 ID 重建推荐人关系。
10. **初始演示数据** — 部署构建时会自动建表，并在客户表为空时写入 10 位示例客户及其 2026 年 1–10 月收支记录；也可在页面点击「载入演示数据」或调用 `POST /api/data/demo` 手动触发。

## 技术栈

- Next.js 15 (App Router) + TypeScript
- Neon Postgres（Serverless HTTP 驱动）+ Drizzle ORM
- Tailwind CSS
- Recharts

## 本地开发

```bash
npm install

# 连接 Vercel 项目并拉取数据库环境变量
vercel link
vercel env pull .env.local

# 本地首次：建表，并在客户表为空时写入演示数据
npm run db:migrate

npm run dev
```

打开 <http://localhost:3000> 即可看到演示数据。若数据库连接失败，页面会给出提示，也可访问 `/api/init` 手动初始化。

## 部署到 Vercel

1. 将本仓库导入 Vercel（New Project）。
2. 在项目的 **Storage / Marketplace** 中安装 **Neon** 集成并连接到项目——`DATABASE_URL`（连接池）、`DATABASE_URL_UNPOOLED`（直连）等环境变量会自动注入。
3. 在 **Settings → Environment Variables** 补齐鉴权相关变量：`INVITE_API_KEY`、`INVITE_API_SECRET`、`AUTH_USER_SALT`（生产环境务必使用随机值）；如需保护手动初始化端点，再设置 `INIT_SECRET`。
4. 直接部署即可。构建阶段（`prebuild`）会自动建表，并在客户表为空时写入 10 位演示客户，无需再访问 `/api/init`。
5. 完成后即可在 `/customers` 使用平台。

> 代码优先读取 `DATABASE_URL`，缺失时回退到旧的 `POSTGRES_URL`，因此从 Vercel Postgres 迁移过来的项目也能直接运行。

> 可选：设置环境变量 `INIT_SECRET`，则需通过 `/api/init?secret=xxx` 访问以保护初始化端点。

## 数据导入 / 导出（JSON）

- 页面入口：`/data`（顶部导航「数据管理」）。
- 导出：`GET /api/data/export`，下载 `customer-management-YYYY-MM-DD.json`，包含全部客户与月度收支。
- 导入：`POST /api/data/import`，请求体为本系统导出的 JSON，或直接的客户数组。
- 导入为**追加模式**，不会删除已有数据；文件内的 `referrerId` 会映射到新插入客户的 ID，重建推荐关系。
- 必填字段只有 `name`；`finance` 为 `{ date: "YYYY-MM-DD", revenue, cost }` 数组。
- 载入演示数据：`POST /api/data/demo`，仅在客户表为空时写入，已有数据时返回 `seeded: false`。

## 数据模型

- `customers`：客户基本信息、用户画像（`actual_needs`）、产品链接（`product_url`）、关系链上线（`referrer_id`，自引用外键，删除上线时置空）以及来源渠道（`source_channel`）。
- `monthly_finance`：每个客户按日（`YYYY-MM-DD`）的 `revenue`（收入）与 `cost`（成本），`customer_id + date` 唯一。

> 已有旧库无需重建：构建时 `scripts/migrate.mjs` 会通过 `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` 幂等地补齐 `referrer_id`、`source_channel` 与 `notes` 字段。

## 数据库迁移

部署构建前会自动执行 `scripts/migrate.mjs`（`prebuild` 钩子）：建表 + 空库写入演示数据。也可手动执行：

```bash
npm run db:migrate    # 建表 + 空库写入演示数据（读取 .env.local 等）
npm run db:push       # 仅用 Drizzle Kit 同步 schema
```
