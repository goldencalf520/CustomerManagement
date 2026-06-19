"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { customers, monthlyFinance } from "@/db/schema";

function str(v: FormDataEntryValue | null): string {
  return (v ?? "").toString().trim();
}

/** 解析推荐人 ID 表单字段，空值返回 null。 */
function parseReferrerId(v: FormDataEntryValue | null): number | null {
  const raw = str(v);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/**
 * 校验把 customerId 的推荐人设为 candidateReferrerId 是否会形成环。
 * 通过沿候选推荐人的上线链向上回溯，若遇到 customerId 本身则说明成环。
 * 新建客户时 customerId 传 null，仅需保证候选存在即可。
 */
async function assertNoReferralCycle(
  customerId: number | null,
  candidateReferrerId: number
): Promise<void> {
  if (customerId !== null && candidateReferrerId === customerId) {
    throw new Error("不能将客户自己设为推荐人");
  }

  let cursor: number | null = candidateReferrerId;
  const visited = new Set<number>();
  while (cursor !== null) {
    if (customerId !== null && cursor === customerId) {
      throw new Error("该推荐人位于当前客户的下线链中，会形成循环关系");
    }
    if (visited.has(cursor)) break; // 数据中已有的环，避免死循环
    visited.add(cursor);

    const rows = await db
      .select({ referrerId: customers.referrerId })
      .from(customers)
      .where(eq(customers.id, cursor))
      .limit(1);

    if (rows.length === 0) {
      throw new Error("所选推荐人不存在");
    }
    cursor = rows[0].referrerId;
  }
}

/**
 * 新建客户。
 */
export async function createCustomer(formData: FormData) {
  const name = str(formData.get("name"));
  if (!name) {
    throw new Error("客户姓名为必填项");
  }

  const referrerId = parseReferrerId(formData.get("referrerId"));
  if (referrerId !== null) {
    await assertNoReferralCycle(null, referrerId);
  }

  const inserted = await db
    .insert(customers)
    .values({
      name,
      company: str(formData.get("company")) || null,
      email: str(formData.get("email")) || null,
      phone: str(formData.get("phone")) || null,
      status: str(formData.get("status")) || "lead",
      actualNeeds: str(formData.get("actualNeeds")) || null,
      productUrl: str(formData.get("productUrl")) || null,
      notes: str(formData.get("notes")) || null,
      sourceChannel: str(formData.get("sourceChannel")) || null,
      referrerId,
    })
    .returning({ id: customers.id });

  revalidatePath("/customers");
  redirect(`/customers/${inserted[0].id}`);
}

/**
 * 更新客户信息（含用户画像与产品链接）。
 */
export async function updateCustomer(id: number, formData: FormData) {
  const name = str(formData.get("name"));
  if (!name) {
    throw new Error("客户姓名为必填项");
  }

  const referrerId = parseReferrerId(formData.get("referrerId"));
  if (referrerId !== null) {
    await assertNoReferralCycle(id, referrerId);
  }

  await db
    .update(customers)
    .set({
      name,
      company: str(formData.get("company")) || null,
      email: str(formData.get("email")) || null,
      phone: str(formData.get("phone")) || null,
      status: str(formData.get("status")) || "lead",
      actualNeeds: str(formData.get("actualNeeds")) || null,
      productUrl: str(formData.get("productUrl")) || null,
      notes: str(formData.get("notes")) || null,
      sourceChannel: str(formData.get("sourceChannel")) || null,
      referrerId,
      updatedAt: new Date(),
    })
    .where(eq(customers.id, id));

  revalidatePath("/customers");
  revalidatePath(`/customers/${id}`);
  redirect(`/customers/${id}`);
}

/**
 * 删除客户（级联删除其财务记录）。
 */
export async function deleteCustomer(id: number) {
  await db.delete(customers).where(eq(customers.id, id));
  revalidatePath("/customers");
  redirect("/customers");
}

/**
 * 新增 / 更新某客户某月的收入与支出（按 customer + month 唯一）。
 */
export async function upsertMonthlyFinance(
  customerId: number,
  formData: FormData
) {
  const date = str(formData.get("date"));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error("日期格式应为 YYYY-MM-DD");
  }
  const revenue = str(formData.get("revenue")) || "0";
  const cost = str(formData.get("cost")) || "0";

  await db
    .insert(monthlyFinance)
    .values({ customerId, date, revenue, cost })
    .onConflictDoUpdate({
      target: [monthlyFinance.customerId, monthlyFinance.date],
      set: { revenue, cost },
    });

  revalidatePath(`/customers/${customerId}`);
}

/**
 * 删除某条月度财务记录。
 */
export async function deleteMonthlyFinance(
  customerId: number,
  financeId: number
) {
  await db.delete(monthlyFinance).where(eq(monthlyFinance.id, financeId));
  revalidatePath(`/customers/${customerId}`);
}
