import { sql } from "@/db";
import { DEMO_CUSTOMERS } from "@/lib/demo-data";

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
  const rows = await sql`SELECT COUNT(*)::int AS count FROM customers;`;
  if (rows[0]?.count > 0) {
    return { seeded: false, reason: "已存在客户数据，跳过种子写入。" };
  }

  const samples = DEMO_CUSTOMERS;

  // 记录每个样本写入后的真实 ID，便于回填关系链（referrer_id）。
  const ids: number[] = [];

  for (const c of samples) {
    const inserted = await sql`
      INSERT INTO customers (name, company, email, phone, status, actual_needs, product_url, notes, source_channel)
      VALUES (${c.name}, ${c.company}, ${c.email}, ${c.phone}, ${c.status}, ${c.actualNeeds}, ${c.productUrl}, ${c.notes}, ${c.sourceChannel})
      RETURNING id;
    `;
    const customerId = inserted[0].id as number;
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

  return { seeded: true, customers: samples.length };
}
