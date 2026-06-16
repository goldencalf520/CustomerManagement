import {
  pgTable,
  serial,
  text,
  varchar,
  numeric,
  timestamp,
  integer,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/**
 * 客户表（Customers）
 * 存储客户基本信息、用户画像（实际需求）以及产品成果链接。
 */
export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  company: varchar("company", { length: 255 }),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 64 }),
  // 客户状态：lead（潜在）/ active（合作中）/ inactive（已流失）
  status: varchar("status", { length: 32 }).notNull().default("lead"),
  // 用户画像：实际需求
  actualNeeds: text("actual_needs"),
  // 产品成果链接（网站 / URL）
  productUrl: text("product_url"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * 月度财务表（Monthly Finance）
 * 每条记录代表某客户在某个月份的收入与成本。
 */
export const monthlyFinance = pgTable(
  "monthly_finance",
  {
    id: serial("id").primaryKey(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    // 月份，格式 YYYY-MM，例如 2026-06
    month: varchar("month", { length: 7 }).notNull(),
    // 收入
    revenue: numeric("revenue", { precision: 14, scale: 2 })
      .notNull()
      .default("0"),
    // 成本 / 支出
    cost: numeric("cost", { precision: 14, scale: 2 }).notNull().default("0"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    // 同一客户同一月份只允许一条记录
    customerMonthIdx: uniqueIndex("customer_month_idx").on(
      table.customerId,
      table.month
    ),
  })
);

export type Customer = typeof customers.$inferSelect;
export type NewCustomer = typeof customers.$inferInsert;
export type MonthlyFinance = typeof monthlyFinance.$inferSelect;
export type NewMonthlyFinance = typeof monthlyFinance.$inferInsert;
