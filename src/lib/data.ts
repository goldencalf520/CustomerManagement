import { eq, ne, desc, asc, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { customers, monthlyFinance } from "@/db/schema";

export type CustomerSummary = {
  id: number;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  status: string;
  productUrl: string | null;
  sourceChannel: string | null;
  referrerId: number | null;
  totalRevenue: number;
  totalCost: number;
  netProfit: number;
};

/** 关系链中某个客户的精简信息（用于推荐人 / 下线列表）。 */
export type RelatedCustomer = {
  id: number;
  name: string;
  company: string | null;
  status: string;
};

/** 关系链图的节点：客户及其上线（referrerId）。 */
export type RelationshipNode = {
  id: number;
  name: string;
  company: string | null;
  status: string;
  sourceChannel: string | null;
  referrerId: number | null;
  netProfit: number;
  // 该客户直接发展的下线数量。
  directReferrals: number;
};

/** 单个来源渠道的聚合统计。 */
export type SourceChannelStat = {
  channel: string | null;
  count: number;
  totalRevenue: number;
  totalCost: number;
  netProfit: number;
};

export type MonthlyPoint = {
  id: number;
  date: string;
  revenue: number;
  cost: number;
  profit: number;
};

export type MonthlyTrendPoint = {
  month: string;
  revenue: number;
  cost: number;
  profit: number;
};

export type StatusStat = {
  status: string;
  count: number;
  totalRevenue: number;
  totalCost: number;
  netProfit: number;
};

export type CustomerDetail = {
  id: number;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  status: string;
  actualNeeds: string | null;
  productUrl: string | null;
  notes: string | null;
  sourceChannel: string | null;
  // 该客户由谁发展而来（上线 / 推荐人）。
  referrerId: number | null;
  referrer: RelatedCustomer | null;
  // 该客户直接发展的下线客户。
  referrals: RelatedCustomer[];
  createdAt: Date;
  finance: MonthlyPoint[];
  totalRevenue: number;
  totalCost: number;
  netProfit: number;
};

function toNum(v: string | number | null): number {
  if (v === null || v === undefined) return 0;
  return typeof v === "number" ? v : parseFloat(v) || 0;
}

/**
 * 客户列表，附带聚合后的总收入 / 总成本 / 净利润。
 * 性能优化：通过 SQL LEFT JOIN 和 GROUP BY 直接在数据库层面完成求和聚合，避免将全部明细拉取到内存中。
 */
export async function getCustomers(): Promise<CustomerSummary[]> {
  const results = await db
    .select({
      id: customers.id,
      name: customers.name,
      company: customers.company,
      email: customers.email,
      phone: customers.phone,
      status: customers.status,
      productUrl: customers.productUrl,
      sourceChannel: customers.sourceChannel,
      referrerId: customers.referrerId,
      totalRevenue: sql<string>`coalesce(sum(${monthlyFinance.revenue}), 0)`,
      totalCost: sql<string>`coalesce(sum(${monthlyFinance.cost}), 0)`,
    })
    .from(customers)
    .leftJoin(monthlyFinance, eq(customers.id, monthlyFinance.customerId))
    .groupBy(customers.id)
    .orderBy(desc(customers.createdAt));

  return results.map((r) => {
    const rev = parseFloat(r.totalRevenue) || 0;
    const cost = parseFloat(r.totalCost) || 0;
    return {
      id: r.id,
      name: r.name,
      company: r.company,
      email: r.email,
      phone: r.phone,
      status: r.status,
      productUrl: r.productUrl,
      sourceChannel: r.sourceChannel,
      referrerId: r.referrerId,
      totalRevenue: rev,
      totalCost: cost,
      netProfit: rev - cost,
    };
  });
}

/**
 * 单个客户详情，含按月排序的财务序列与汇总。
 * 性能优化：使用 Promise.all 并行查询客户基本信息和月度收支明细，降低网络延迟。
 */
export async function getCustomerById(
  id: number
): Promise<CustomerDetail | null> {
  const [cResult, financeResult, referralsResult] = await Promise.all([
    db
      .select()
      .from(customers)
      .where(eq(customers.id, id))
      .limit(1),
    db
      .select()
      .from(monthlyFinance)
      .where(eq(monthlyFinance.customerId, id))
      .orderBy(asc(monthlyFinance.date)),
    // 该客户直接发展的下线客户。
    db
      .select({
        id: customers.id,
        name: customers.name,
        company: customers.company,
        status: customers.status,
      })
      .from(customers)
      .where(eq(customers.referrerId, id))
      .orderBy(desc(customers.createdAt)),
  ]);

  const c = cResult[0];
  if (!c) return null;

  // 查询上线（推荐人）信息。
  let referrer: RelatedCustomer | null = null;
  if (c.referrerId) {
    const refResult = await db
      .select({
        id: customers.id,
        name: customers.name,
        company: customers.company,
        status: customers.status,
      })
      .from(customers)
      .where(eq(customers.id, c.referrerId))
      .limit(1);
    referrer = refResult[0] ?? null;
  }

  const points: MonthlyPoint[] = financeResult.map((f) => {
    const revenue = toNum(f.revenue);
    const cost = toNum(f.cost);
    return { id: f.id, date: f.date, revenue, cost, profit: revenue - cost };
  });

  const totalRevenue = points.reduce((s, p) => s + p.revenue, 0);
  const totalCost = points.reduce((s, p) => s + p.cost, 0);

  return {
    id: c.id,
    name: c.name,
    company: c.company,
    email: c.email,
    phone: c.phone,
    status: c.status,
    actualNeeds: c.actualNeeds,
    productUrl: c.productUrl,
    notes: c.notes,
    sourceChannel: c.sourceChannel,
    referrerId: c.referrerId,
    referrer,
    referrals: referralsResult,
    createdAt: c.createdAt,
    finance: points,
    totalRevenue,
    totalCost,
    netProfit: totalRevenue - totalCost,
  };
}

/**
 * 获取可作为「推荐人」的客户候选列表（id + name）。
 * 编辑场景下可传入 excludeId 排除客户自身，避免把自己设为上线。
 */
export async function getCustomerOptions(
  excludeId?: number
): Promise<{ id: number; name: string; company: string | null }[]> {
  const base = db
    .select({
      id: customers.id,
      name: customers.name,
      company: customers.company,
    })
    .from(customers)
    .orderBy(asc(customers.name));

  if (excludeId !== undefined) {
    return base.where(ne(customers.id, excludeId));
  }
  return base;
}

/**
 * 客户关系链图数据：返回所有客户及其上线（referrerId），
 * 并附带净利润与直接下线数量，供前端构建树状关系图。
 */
export async function getRelationshipGraph(): Promise<RelationshipNode[]> {
  const referral = alias(customers, "referral");

  const rows = await db
    .select({
      id: customers.id,
      name: customers.name,
      company: customers.company,
      status: customers.status,
      sourceChannel: customers.sourceChannel,
      referrerId: customers.referrerId,
      totalRevenue: sql<string>`coalesce(sum(${monthlyFinance.revenue}), 0)`,
      totalCost: sql<string>`coalesce(sum(${monthlyFinance.cost}), 0)`,
      directReferrals: sql<string>`count(distinct ${referral.id})`,
    })
    .from(customers)
    .leftJoin(monthlyFinance, eq(customers.id, monthlyFinance.customerId))
    .leftJoin(referral, eq(referral.referrerId, customers.id))
    .groupBy(customers.id)
    .orderBy(asc(customers.createdAt));

  return rows.map((r) => {
    const rev = parseFloat(r.totalRevenue) || 0;
    const cost = parseFloat(r.totalCost) || 0;
    return {
      id: r.id,
      name: r.name,
      company: r.company,
      status: r.status,
      sourceChannel: r.sourceChannel,
      referrerId: r.referrerId,
      netProfit: rev - cost,
      directReferrals: parseInt(r.directReferrals, 10) || 0,
    };
  });
}

/**
 * 数据管理页使用的基础统计：客户数与财务记录数。
 */
export async function getDataStats(): Promise<{
  customers: number;
  finance: number;
}> {
  const [customerCount] = await db
    .select({ count: sql<string>`count(*)` })
    .from(customers);
  const [financeCount] = await db
    .select({ count: sql<string>`count(*)` })
    .from(monthlyFinance);

  return {
    customers: Number(customerCount?.count ?? 0),
    finance: Number(financeCount?.count ?? 0),
  };
}

/**
 * 全客户按月的收入 / 成本 / 利润趋势，用于数据分析页。
 */
export async function getMonthlyFinanceTrend(): Promise<MonthlyTrendPoint[]> {
  const rows = await db
    .select({
      month: sql<string>`left(${monthlyFinance.date}, 7)`,
      revenue: sql<string>`coalesce(sum(${monthlyFinance.revenue}), 0)`,
      cost: sql<string>`coalesce(sum(${monthlyFinance.cost}), 0)`,
    })
    .from(monthlyFinance)
    .groupBy(sql`left(${monthlyFinance.date}, 7)`)
    .orderBy(asc(sql`left(${monthlyFinance.date}, 7)`));

  return rows.map((row) => {
    const revenue = toNum(row.revenue);
    const cost = toNum(row.cost);
    return {
      month: row.month,
      revenue,
      cost,
      profit: revenue - cost,
    };
  });
}

/**
 * 按客户状态聚合的客户数、收入、成本与净利润。
 */
export async function getStatusStats(): Promise<StatusStat[]> {
  const rows = await db
    .select({
      status: customers.status,
      count: sql<string>`count(distinct ${customers.id})`,
      totalRevenue: sql<string>`coalesce(sum(${monthlyFinance.revenue}), 0)`,
      totalCost: sql<string>`coalesce(sum(${monthlyFinance.cost}), 0)`,
    })
    .from(customers)
    .leftJoin(monthlyFinance, eq(customers.id, monthlyFinance.customerId))
    .groupBy(customers.status)
    .orderBy(asc(customers.status));

  return rows.map((row) => {
    const revenue = toNum(row.totalRevenue);
    const cost = toNum(row.totalCost);
    return {
      status: row.status,
      count: parseInt(row.count, 10) || 0,
      totalRevenue: revenue,
      totalCost: cost,
      netProfit: revenue - cost,
    };
  });
}

/**
 * 客户来源渠道分析：按渠道聚合客户数量与收入 / 成本 / 净利润。
 */
export async function getSourceChannelStats(): Promise<SourceChannelStat[]> {
  // 先按客户聚合财务，再按渠道汇总，避免 join 带来的重复计数。
  const perCustomer = db
    .select({
      channel: customers.sourceChannel,
      revenue: sql<string>`coalesce(sum(${monthlyFinance.revenue}), 0)`.as(
        "revenue"
      ),
      cost: sql<string>`coalesce(sum(${monthlyFinance.cost}), 0)`.as("cost"),
    })
    .from(customers)
    .leftJoin(monthlyFinance, eq(customers.id, monthlyFinance.customerId))
    .groupBy(customers.id, customers.sourceChannel)
    .as("per_customer");

  const rows = await db
    .select({
      channel: perCustomer.channel,
      count: sql<string>`count(*)`,
      totalRevenue: sql<string>`coalesce(sum(${perCustomer.revenue}), 0)`,
      totalCost: sql<string>`coalesce(sum(${perCustomer.cost}), 0)`,
    })
    .from(perCustomer)
    .groupBy(perCustomer.channel);

  return rows.map((r) => {
    const rev = parseFloat(r.totalRevenue) || 0;
    const cost = parseFloat(r.totalCost) || 0;
    return {
      channel: r.channel,
      count: parseInt(r.count, 10) || 0,
      totalRevenue: rev,
      totalCost: cost,
      netProfit: rev - cost,
    };
  });
}
