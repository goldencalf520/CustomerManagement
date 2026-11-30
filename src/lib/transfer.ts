import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { customers, monthlyFinance } from "@/db/schema";

/** 导出文件里的财务记录（金额已转为 number，便于阅读）。 */
export type ExportFinanceRecord = {
  date: string;
  revenue: number;
  cost: number;
};

/** 导出文件里的客户记录。 */
export type ExportCustomerRecord = {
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
  referrerId: number | null;
  createdAt: string;
  updatedAt: string;
  finance: ExportFinanceRecord[];
};

export type ExportPayload = {
  version: 1;
  exportedAt: string;
  customers: ExportCustomerRecord[];
};

export type ImportResult = {
  customers: number;
  finance: number;
  referrers: number;
};

/** 数据校验失败：由 API 路由转成 400，而不是 500。 */
export class ImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImportError";
  }
}

function toNumber(value: string | number | null): number {
  if (value === null) return 0;
  return typeof value === "number" ? value : Number.parseFloat(value) || 0;
}

function toIsoString(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

/**
 * 导出全部客户及其月度收支，结构为：
 * { version: 1, exportedAt, customers: [{ ...客户字段, finance: [...] }] }
 */
export async function exportAllData(): Promise<ExportPayload> {
  const customerRows = await db
    .select()
    .from(customers)
    .orderBy(asc(customers.id));

  const financeRows = await db
    .select()
    .from(monthlyFinance)
    .orderBy(asc(monthlyFinance.customerId), asc(monthlyFinance.date));

  const financeByCustomer = new Map<number, ExportFinanceRecord[]>();
  for (const row of financeRows) {
    const list = financeByCustomer.get(row.customerId) ?? [];
    list.push({
      date: row.date,
      revenue: toNumber(row.revenue),
      cost: toNumber(row.cost),
    });
    financeByCustomer.set(row.customerId, list);
  }

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    customers: customerRows.map((row) => ({
      id: row.id,
      name: row.name,
      company: row.company,
      email: row.email,
      phone: row.phone,
      status: row.status,
      actualNeeds: row.actualNeeds,
      productUrl: row.productUrl,
      notes: row.notes,
      sourceChannel: row.sourceChannel,
      referrerId: row.referrerId,
      createdAt: toIsoString(row.createdAt),
      updatedAt: toIsoString(row.updatedAt),
      finance: financeByCustomer.get(row.id) ?? [],
    })),
  };
}

type RawObject = Record<string, unknown>;

function isObject(value: unknown): value is RawObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(
  obj: RawObject,
  key: string,
  options: { max: number; required?: boolean; label?: string }
): string | null {
  const label = options.label ?? key;
  const raw = obj[key];
  if (raw === undefined || raw === null || raw === "") {
    if (options.required) throw new ImportError(`${label}不能为空`);
    return null;
  }
  if (typeof raw !== "string") throw new ImportError(`${label}必须是字符串`);
  const value = raw.trim();
  if (!value) {
    if (options.required) throw new ImportError(`${label}不能为空`);
    return null;
  }
  if (value.length > options.max) {
    throw new ImportError(`${label}长度不能超过 ${options.max} 个字符`);
  }
  return value;
}

function readLegacyId(value: unknown): number | null {
  if (value === undefined || value === null || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function readOptionalId(value: unknown, label: string): number | null {
  if (value === undefined || value === null || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(n) || n <= 0) {
    throw new ImportError(`${label}必须是正整数`);
  }
  return n;
}

function readAmount(obj: RawObject, key: string, label: string): string {
  const raw = obj[key];
  if (raw === undefined || raw === null || raw === "") return "0.00";
  const n =
    typeof raw === "number"
      ? raw
      : typeof raw === "string" && raw.trim() !== ""
        ? Number(raw)
        : Number.NaN;
  if (!Number.isFinite(n)) throw new ImportError(`${label}必须是数字`);
  if (Math.abs(n) > 99_999_999_999.99) {
    throw new ImportError(`${label}超出允许范围`);
  }
  return n.toFixed(2);
}

function readDate(value: unknown): Date | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

type ParsedFinance = {
  date: string;
  revenue: string;
  cost: string;
};

type ParsedCustomer = {
  /** 导出文件中的原 ID，用于重建推荐人关系；导入后 ID 会重新分配。 */
  legacyId: number | null;
  referrerLegacyId: number | null;
  values: typeof customers.$inferInsert;
  finance: ParsedFinance[];
};

function parseFinance(obj: RawObject, label: string): ParsedFinance[] {
  const raw = obj.finance ?? obj.monthlyFinance;
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) {
    throw new ImportError(`${label}的 finance 必须是数组`);
  }

  // 同一客户同一天只保留最后一条，避免触发唯一索引冲突。
  const byDate = new Map<string, ParsedFinance>();
  raw.forEach((item, index) => {
    const itemLabel = `${label}第 ${index + 1} 条财务记录`;
    if (!isObject(item)) throw new ImportError(`${itemLabel}格式不正确`);
    const date = readString(item, "date", {
      max: 10,
      required: true,
      label: `${itemLabel}的日期`,
    });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date!)) {
      throw new ImportError(`${itemLabel}的日期格式应为 YYYY-MM-DD`);
    }
    byDate.set(date!, {
      date: date!,
      revenue: readAmount(item, "revenue", `${itemLabel}的收入`),
      cost: readAmount(item, "cost", `${itemLabel}的成本`),
    });
  });

  return Array.from(byDate.values());
}

function parseCustomer(raw: unknown, index: number): ParsedCustomer {
  const label = `第 ${index + 1} 位客户`;
  if (!isObject(raw)) throw new ImportError(`${label}格式不正确`);

  const name = readString(raw, "name", {
    max: 255,
    required: true,
    label: `${label}的姓名`,
  });
  const status = readString(raw, "status", { max: 32 }) ?? "lead";

  return {
    legacyId: readLegacyId(raw.id),
    referrerLegacyId: readOptionalId(raw.referrerId, `${label}的 referrerId`),
    values: {
      name: name!,
      company: readString(raw, "company", { max: 255 }),
      email: readString(raw, "email", { max: 255 }),
      phone: readString(raw, "phone", { max: 64 }),
      status: ["lead", "active", "inactive"].includes(status) ? status : "lead",
      actualNeeds: readString(raw, "actualNeeds", { max: 10000 }),
      productUrl: readString(raw, "productUrl", { max: 2000 }),
      notes: readString(raw, "notes", { max: 10000 }),
      sourceChannel: readString(raw, "sourceChannel", { max: 64 }),
      referrerId: null,
      createdAt: readDate(raw.createdAt) ?? new Date(),
      updatedAt: readDate(raw.updatedAt) ?? new Date(),
    },
    finance: parseFinance(raw, label),
  };
}

/**
 * 校验并规范化导入 JSON。支持两种顶层结构：
 * 1. 本系统导出的对象：{ version, customers: [...] }
 * 2. 直接传客户数组：[{ name, ... }, ...]
 */
export function parseImportPayload(payload: unknown): ParsedCustomer[] {
  const rawCustomers = Array.isArray(payload)
    ? payload
    : isObject(payload) && Array.isArray(payload.customers)
      ? payload.customers
      : null;

  if (!rawCustomers) {
    throw new ImportError("JSON 格式不正确：需要 customers 数组");
  }
  if (rawCustomers.length === 0) {
    throw new ImportError("customers 数组为空，没有可导入的数据");
  }
  if (rawCustomers.length > 1000) {
    throw new ImportError("单次最多导入 1000 位客户，请拆分文件后重试");
  }

  return rawCustomers.map(parseCustomer);
}

/**
 * 导入客户及月度收支。
 * 采用追加方式：不会删除已有数据；文件内的推荐人关系会按新 ID 重建。
 */
export async function importAllData(payload: unknown): Promise<ImportResult> {
  const parsed = parseImportPayload(payload);

  const inserted = await db
    .insert(customers)
    .values(parsed.map((item) => item.values))
    .returning({ id: customers.id });

  const idMap = new Map<number, number>();
  parsed.forEach((item, index) => {
    if (item.legacyId !== null) idMap.set(item.legacyId, inserted[index].id);
  });

  let referrers = 0;
  for (let index = 0; index < parsed.length; index += 1) {
    const legacyReferrerId = parsed[index].referrerLegacyId;
    if (legacyReferrerId === null) continue;

    const newReferrerId = idMap.get(legacyReferrerId);
    const newCustomerId = inserted[index].id;
    if (!newReferrerId || newReferrerId === newCustomerId) continue;

    await db
      .update(customers)
      .set({ referrerId: newReferrerId })
      .where(eq(customers.id, newCustomerId));
    referrers += 1;
  }

  const financeValues: (typeof monthlyFinance.$inferInsert)[] = [];
  parsed.forEach((item, index) => {
    for (const record of item.finance) {
      financeValues.push({
        customerId: inserted[index].id,
        date: record.date,
        revenue: record.revenue,
        cost: record.cost,
      });
    }
  });

  // 分批写入，避免单条 SQL 参数过多。
  for (let offset = 0; offset < financeValues.length; offset += 500) {
    await db
      .insert(monthlyFinance)
      .values(financeValues.slice(offset, offset + 500))
      .onConflictDoNothing();
  }

  return {
    customers: inserted.length,
    finance: financeValues.length,
    referrers,
  };
}
