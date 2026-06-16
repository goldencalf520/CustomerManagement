import { sql } from "@vercel/postgres";

/**
 * 创建数据表（若不存在）。
 * 在没有引入 drizzle-kit 迁移流程的情况下，可直接通过 /api/init 端点完成建表。
 */
export async function createTables() {
  await sql`
    CREATE TABLE IF NOT EXISTS customers (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      company VARCHAR(255),
      email VARCHAR(255),
      phone VARCHAR(64),
      status VARCHAR(32) NOT NULL DEFAULT 'lead',
      actual_needs TEXT,
      product_url TEXT,
      notes TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS monthly_finance (
      id SERIAL PRIMARY KEY,
      customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      month VARCHAR(7) NOT NULL,
      revenue NUMERIC(14, 2) NOT NULL DEFAULT 0,
      cost NUMERIC(14, 2) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS customer_month_idx
      ON monthly_finance (customer_id, month);
  `;
}

/**
 * 写入示例数据（仅当 customers 表为空时）。
 */
export async function seedSampleData() {
  const { rows } = await sql`SELECT COUNT(*)::int AS count FROM customers;`;
  if (rows[0]?.count > 0) {
    return { seeded: false, reason: "已存在客户数据，跳过种子写入。" };
  }

  const samples = [
    {
      name: "张伟",
      company: "蓝海科技有限公司",
      email: "zhangwei@bluesea.com",
      phone: "138-0000-1111",
      status: "active",
      actualNeeds: "需要一套企业官网 + 在线预约系统，提升获客转化率。",
      productUrl: "https://bluesea-demo.vercel.app",
      finance: [
        { month: "2026-01", revenue: 20000, cost: 8000 },
        { month: "2026-02", revenue: 22000, cost: 8500 },
        { month: "2026-03", revenue: 25000, cost: 9000 },
        { month: "2026-04", revenue: 24000, cost: 9200 },
        { month: "2026-05", revenue: 28000, cost: 9500 },
        { month: "2026-06", revenue: 30000, cost: 10000 },
      ],
    },
    {
      name: "李娜",
      company: "云上电商工作室",
      email: "lina@cloudshop.com",
      phone: "139-2222-3333",
      status: "active",
      actualNeeds: "搭建独立站并接入支付与数据看板，需要长期运维支持。",
      productUrl: "https://cloudshop-demo.vercel.app",
      finance: [
        { month: "2026-03", revenue: 15000, cost: 6000 },
        { month: "2026-04", revenue: 18000, cost: 6500 },
        { month: "2026-05", revenue: 21000, cost: 7000 },
        { month: "2026-06", revenue: 23000, cost: 7200 },
      ],
    },
    {
      name: "王强",
      company: "初创团队 Demo",
      email: "wangqiang@startup.io",
      phone: "137-4444-5555",
      status: "lead",
      actualNeeds: "处于需求沟通阶段，计划开发一款 SaaS 工具的落地页。",
      productUrl: "",
      finance: [],
    },
  ];

  for (const c of samples) {
    const inserted = await sql`
      INSERT INTO customers (name, company, email, phone, status, actual_needs, product_url)
      VALUES (${c.name}, ${c.company}, ${c.email}, ${c.phone}, ${c.status}, ${c.actualNeeds}, ${c.productUrl})
      RETURNING id;
    `;
    const customerId = inserted.rows[0].id as number;

    for (const f of c.finance) {
      await sql`
        INSERT INTO monthly_finance (customer_id, month, revenue, cost)
        VALUES (${customerId}, ${f.month}, ${f.revenue}, ${f.cost})
        ON CONFLICT (customer_id, month) DO NOTHING;
      `;
    }
  }

  return { seeded: true };
}
