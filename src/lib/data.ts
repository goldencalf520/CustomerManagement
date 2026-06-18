import { eq, desc, asc, sql } from "drizzle-orm";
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
  totalRevenue: number;
  totalCost: number;
  netProfit: number;
};

export type MonthlyPoint = {
  id: number;
  month: string;
  revenue: number;
  cost: number;
  profit: number;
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
  const [cResult, financeResult] = await Promise.all([
    db
      .select()
      .from(customers)
      .where(eq(customers.id, id))
      .limit(1),
    db
      .select()
      .from(monthlyFinance)
      .where(eq(monthlyFinance.customerId, id))
      .orderBy(asc(monthlyFinance.month)),
  ]);

  const c = cResult[0];
  if (!c) return null;

  const points: MonthlyPoint[] = financeResult.map((f) => {
    const revenue = toNum(f.revenue);
    const cost = toNum(f.cost);
    return { id: f.id, month: f.month, revenue, cost, profit: revenue - cost };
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
    createdAt: c.createdAt,
    finance: points,
    totalRevenue,
    totalCost,
    netProfit: totalRevenue - totalCost,
  };
}
