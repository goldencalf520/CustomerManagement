import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { loadEnvFile } from "node:process";

// 本地执行时读取 Next.js 常用的环境变量文件；Vercel 构建环境已注入变量，不受影响。
for (const file of [".env.local", ".env.development.local", ".env"]) {
  if (existsSync(file)) {
    loadEnvFile(file);
  }
}

/**
 * 构建期数据库迁移脚本。
 *
 * 在 `next build` 之前（prebuild 钩子）执行：
 * 1. 使用幂等的 `CREATE TABLE IF NOT EXISTS` 建表；
 * 2. 客户表为空时自动写入演示数据（10 位客户 + 月度收支）。
 *
 * 当未配置 DATABASE_URL（例如本地无数据库时）会直接跳过，
 * 以保证构建本身不会因为缺少数据库而失败。
 */
async function migrate() {
  const connectionString =
    process.env.DATABASE_URL ?? process.env.POSTGRES_URL;

  if (!connectionString) {
    console.warn(
      "[migrate] 未检测到 DATABASE_URL，跳过数据库迁移。" +
        "（在 Vercel 上连接 Neon 数据库后会自动注入该变量）"
    );
    return;
  }

  console.log("[migrate] 开始执行数据库迁移……");

  // 仅在确实需要连接数据库时才加载依赖，避免无数据库环境下因缺少依赖而报错。
  const { neon } = await import("@neondatabase/serverless");
  const sql = neon(connectionString);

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
  await sql`
    ALTER TABLE customers
      ADD COLUMN IF NOT EXISTS notes TEXT;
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
    console.warn("[migrate] 字段迁移警告:", err);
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

  // 客户表为空时自动写入演示数据；已有数据时只做结构迁移，不覆盖业务数据。
  const demoCustomers = JSON.parse(
    await readFile(new URL("../src/lib/demo-data.json", import.meta.url), "utf8")
  );
  const countRows = await sql`SELECT COUNT(*)::int AS count FROM customers;`;
  const existingCount = Number(countRows[0]?.count ?? 0);

  if (existingCount > 0) {
    console.log(`[migrate] 已有 ${existingCount} 位客户，跳过演示数据写入。`);
  } else if (!Array.isArray(demoCustomers) || demoCustomers.length === 0) {
    console.warn("[migrate] 演示数据为空，跳过写入。");
  } else {
    console.log(`[migrate] 客户表为空，写入 ${demoCustomers.length} 位演示客户……`);
    const ids = [];

    for (const customer of demoCustomers) {
      const inserted = await sql`
        INSERT INTO customers (name, company, email, phone, status, actual_needs, product_url, notes, source_channel)
        VALUES (${customer.name}, ${customer.company}, ${customer.email}, ${customer.phone}, ${customer.status}, ${customer.actualNeeds}, ${customer.productUrl}, ${customer.notes}, ${customer.sourceChannel})
        RETURNING id;
      `;
      const customerId = inserted[0].id;
      ids.push(customerId);

      for (const finance of customer.finance) {
        await sql`
          INSERT INTO monthly_finance (customer_id, date, revenue, cost)
          VALUES (${customerId}, ${finance.date}, ${finance.revenue}, ${finance.cost})
          ON CONFLICT (customer_id, date) DO NOTHING;
        `;
      }
    }

    for (let i = 0; i < demoCustomers.length; i += 1) {
      const referrerIndex = demoCustomers[i].referrerIndex;
      if (referrerIndex !== null && referrerIndex !== undefined && ids[referrerIndex]) {
        await sql`
          UPDATE customers SET referrer_id = ${ids[referrerIndex]} WHERE id = ${ids[i]};
        `;
      }
    }

    console.log("[migrate] 演示数据写入完成。");
  }

  console.log("[migrate] 数据库迁移完成。");
}

migrate()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("[migrate] 数据库迁移失败：", err);
    process.exit(1);
  });
