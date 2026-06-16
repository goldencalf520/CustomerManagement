"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { customers, monthlyFinance } from "@/db/schema";

function str(v: FormDataEntryValue | null): string {
  return (v ?? "").toString().trim();
}

/**
 * 新建客户。
 */
export async function createCustomer(formData: FormData) {
  const name = str(formData.get("name"));
  if (!name) {
    throw new Error("客户姓名为必填项");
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
  const month = str(formData.get("month"));
  if (!/^\d{4}-\d{2}$/.test(month)) {
    throw new Error("月份格式应为 YYYY-MM");
  }
  const revenue = str(formData.get("revenue")) || "0";
  const cost = str(formData.get("cost")) || "0";

  await db
    .insert(monthlyFinance)
    .values({ customerId, month, revenue, cost })
    .onConflictDoUpdate({
      target: [monthlyFinance.customerId, monthlyFinance.month],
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
