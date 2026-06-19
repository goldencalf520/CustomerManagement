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
  // 客户关系链：该客户由哪位客户发展而来（推荐人 / 上线经销商）。
  // 自引用外键，删除上线客户时置空，避免误删下线客户。
  referrerId: integer("referrer_id").references((): any => customers.id, {
    onDelete: "set null",
  }),
  // 客户来源渠道：标明客户通过何种渠道与我建立关联，
  // 例如 video（视频推广）/ in_person（面对面沟通）/ referral（客户转介绍）等。
  sourceChannel: varchar("source_channel", { length: 64 }),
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
    // 日期，格式 YYYY-MM-DD，例如 2026-06-18
    date: varchar("date", { length: 10 }).notNull(),
    // 收入
    revenue: numeric("revenue", { precision: 14, scale: 2 })
      .notNull()
      .default("0"),
    // 成本 / 支出
    cost: numeric("cost", { precision: 14, scale: 2 }).notNull().default("0"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    // 同一客户同一日期只允许一条记录
    customerDateIdx: uniqueIndex("customer_date_idx").on(
      table.customerId,
      table.date
    ),
  })
);

export type Customer = typeof customers.$inferSelect;
export type NewCustomer = typeof customers.$inferInsert;
export type MonthlyFinance = typeof monthlyFinance.$inferSelect;
export type NewMonthlyFinance = typeof monthlyFinance.$inferInsert;
