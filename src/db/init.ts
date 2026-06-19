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
      referrer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      source_channel VARCHAR(64),
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `;

  // 兼容已存在的旧表：补充客户关系链与来源渠道字段（幂等）。
  await sql`
    ALTER TABLE customers
      ADD COLUMN IF NOT EXISTS referrer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL;
  `;
  await sql`
    ALTER TABLE customers
      ADD COLUMN IF NOT EXISTS source_channel VARCHAR(64);
  `;

  // 兼容已存在的旧表：检查是否存在 monthly_finance 且包含 month 列，若是则重命名并扩容长度
  try {
    await sql`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 
          FROM information_schema.columns 
          WHERE table_name='monthly_finance' AND column_name='month'
        ) THEN
          DROP INDEX IF EXISTS customer_month_idx;
          ALTER TABLE monthly_finance RENAME COLUMN month TO date;
          ALTER TABLE monthly_finance ALTER COLUMN date TYPE VARCHAR(10);
        END IF;
      END $$;
    `;
  } catch (err) {
    console.warn("字段迁移警告:", err);
  }

  await sql`
    CREATE TABLE IF NOT EXISTS monthly_finance (
      id SERIAL PRIMARY KEY,
      customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      date VARCHAR(10) NOT NULL,
      revenue NUMERIC(14, 2) NOT NULL DEFAULT 0,
      cost NUMERIC(14, 2) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS customer_date_idx
      ON monthly_finance (customer_id, date);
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
      // 通过视频推广被吸引；作为核心经销商，会持续带来下线客户。
      sourceChannel: "video",
      referrerIndex: null as number | null,
      finance: [
        { date: "2026-01-15", revenue: 20000, cost: 8000 },
        { date: "2026-02-15", revenue: 22000, cost: 8500 },
        { date: "2026-03-15", revenue: 25000, cost: 9000 },
        { date: "2026-04-15", revenue: 24000, cost: 9200 },
        { date: "2026-05-15", revenue: 28000, cost: 9500 },
        { date: "2026-06-15", revenue: 30000, cost: 10000 },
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
      // 由张伟转介绍而来。
      sourceChannel: "referral",
      referrerIndex: 0,
      finance: [
        { date: "2026-03-15", revenue: 15000, cost: 6000 },
        { date: "2026-04-15", revenue: 18000, cost: 6500 },
        { date: "2026-05-15", revenue: 21000, cost: 7000 },
        { date: "2026-06-15", revenue: 23000, cost: 7200 },
      ],
    },
    {
      name: "王强",
      company: "初创团队 Demo",
      email: "wangqiang@startup.io",
      phone: "137-4444-5555",
      status: "lead",
      actualNeeds: "处于需求沟通阶段，计划开发一款 SaaS 工具 of 落地页。",
      productUrl: "",
      // 由李娜（张伟的下线）继续转介绍，形成二级关系链。
      sourceChannel: "referral",
      referrerIndex: 1,
      finance: [],
    },
    {
      name: "赵敏",
      company: "敏行设计",
      email: "zhaomin@minxing.com",
      phone: "136-6666-7777",
      status: "active",
      actualNeeds: "面谈后确定为线下门店搭建品牌官网与预约小程序。",
      productUrl: "https://minxing-demo.vercel.app",
      // 通过面对面沟通建立关联。
      sourceChannel: "in_person",
      referrerIndex: null,
      finance: [
        { date: "2026-05-15", revenue: 12000, cost: 5000 },
        { date: "2026-06-15", revenue: 16000, cost: 5600 },
      ],
    },
  ];

  // 记录每个样本写入后的真实 ID，便于回填关系链（referrer_id）。
  const ids: number[] = [];

  for (const c of samples) {
    const inserted = await sql`
      INSERT INTO customers (name, company, email, phone, status, actual_needs, product_url, source_channel)
      VALUES (${c.name}, ${c.company}, ${c.email}, ${c.phone}, ${c.status}, ${c.actualNeeds}, ${c.productUrl}, ${c.sourceChannel})
      RETURNING id;
    `;
    const customerId = inserted.rows[0].id as number;
    ids.push(customerId);

    for (const f of c.finance) {
      await sql`
        INSERT INTO monthly_finance (customer_id, date, revenue, cost)
        VALUES (${customerId}, ${f.date}, ${f.revenue}, ${f.cost})
        ON CONFLICT (customer_id, date) DO NOTHING;
      `;
    }
  }

  // 回填关系链：将每个样本的推荐人指向对应的真实客户 ID。
  for (let i = 0; i < samples.length; i++) {
    const refIdx = samples[i].referrerIndex;
    if (refIdx !== null && refIdx !== undefined) {
      await sql`
        UPDATE customers SET referrer_id = ${ids[refIdx]} WHERE id = ${ids[i]};
      `;
    }
  }

  return { seeded: true };
}
