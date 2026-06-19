# 客户管理平台 (Customer Management)

基于 **Next.js 14（App Router）+ Vercel Postgres** 的客户管理平台，可一键部署到 Vercel。

## 功能

1. **客户列表页面** — 概览所有客户，含状态、收入、成本与净利润汇总。
2. **客户详情** — 查看与编辑单个客户的完整信息。
3. **用户画像** — 客户的实际需求、带来的利润（净）以及消耗的成本。
4. **产品成果链接** — 为客户绑定其产品网站 / URL。
5. **每月收入与支出图表** — 使用 Recharts 展示月度收入、成本与利润趋势，并可逐月增删改。
6. **客户关系链图** — 记录每位客户由谁发展而来（推荐人 / 上线经销商），并以树状图（`/relationships`）展示经销 / 转介绍的层级关系。
7. **客户来源渠道分析** — 为客户标注来源渠道（视频推广、面对面沟通、客户转介绍、社交媒体等），并在 `/sources` 以饼图与明细表分析各渠道的获客数量与净利润。
8. **Vercel 部署 + 内置数据库** — 使用 Vercel Postgres（`@vercel/postgres`）。

## 技术栈

- Next.js 14 (App Router) + TypeScript
- Vercel Postgres + Drizzle ORM
- Tailwind CSS
- Recharts

## 本地开发

```bash
npm install

# 连接 Vercel 项目并拉取数据库环境变量
vercel link
vercel env pull .env.development.local

npm run dev
```

打开 <http://localhost:3000>，首次访问会提示初始化数据库；访问 `/api/init` 即可建表并写入示例数据。

## 部署到 Vercel

1. 将本仓库导入 Vercel（New Project）。
2. 在项目的 **Storage** 标签中创建一个 **Postgres** 数据库并连接到项目——`POSTGRES_URL` 等环境变量会自动注入。
3. 部署完成后访问一次 `https://<your-app>.vercel.app/api/init` 完成建表与示例数据写入。
4. 完成后即可在 `/customers` 使用平台。

> 可选：设置环境变量 `INIT_SECRET`，则需通过 `/api/init?secret=xxx` 访问以保护初始化端点。

## 数据模型

- `customers`：客户基本信息、用户画像（`actual_needs`）、产品链接（`product_url`）、关系链上线（`referrer_id`，自引用外键，删除上线时置空）以及来源渠道（`source_channel`）。
- `monthly_finance`：每个客户按月（`YYYY-MM`）的 `revenue`（收入）与 `cost`（成本），`customer_id + month` 唯一。

> 已有旧库无需重建：访问一次 `/api/init` 会通过 `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` 幂等地补齐 `referrer_id` 与 `source_channel` 字段。

## 数据库迁移（可选）

除使用 `/api/init` 建表外，也可使用 Drizzle Kit：

```bash
npm run db:push      # 将 schema 同步到数据库
```
