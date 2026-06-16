import { eq, desc, asc } from "drizzle-orm";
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
 */
export async function getCustomers(): Promise<CustomerSummary[]> {
  const list = await db
    .select()
    .from(customers)
    .orderBy(desc(customers.createdAt));

  const finance = await db.select().from(monthlyFinance);

  const totals = new Map<number, { revenue: number; cost: number }>();
  for (const f of finance) {
    const t = totals.get(f.customerId) ?? { revenue: 0, cost: 0 };
    t.revenue += toNum(f.revenue);
    t.cost += toNum(f.cost);
    totals.set(f.customerId, t);
  }

  return list.map((c) => {
    const t = totals.get(c.id) ?? { revenue: 0, cost: 0 };
    return {
      id: c.id,
      name: c.name,
      company: c.company,
      email: c.email,
      phone: c.phone,
      status: c.status,
      productUrl: c.productUrl,
      totalRevenue: t.revenue,
      totalCost: t.cost,
      netProfit: t.revenue - t.cost,
    };
  });
}

/**
 * 单个客户详情，含按月排序的财务序列与汇总。
 */
export async function getCustomerById(
  id: number
): Promise<CustomerDetail | null> {
  const [c] = await db
    .select()
    .from(customers)
    .where(eq(customers.id, id))
    .limit(1);

  if (!c) return null;

  const finance = await db
    .select()
    .from(monthlyFinance)
    .where(eq(monthlyFinance.customerId, id))
    .orderBy(asc(monthlyFinance.month));

  const points: MonthlyPoint[] = finance.map((f) => {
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
