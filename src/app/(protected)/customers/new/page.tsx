import Link from "next/link";
import { createCustomer } from "@/lib/actions";
import { getCustomerOptions } from "@/lib/data";
import CustomerForm from "@/components/CustomerForm";

export const dynamic = "force-dynamic";

export default async function NewCustomerPage() {
  const referrerOptions = await getCustomerOptions();

  return (
    <div className="space-y-6">
      <div>
        <Link href="/customers" className="text-sm text-gray-500 hover:text-brand">
          ← 返回客户列表
        </Link>
        <h1 className="mt-2 text-2xl font-bold">新建客户</h1>
      </div>
      <CustomerForm
        action={createCustomer}
        submitLabel="创建客户"
        referrerOptions={referrerOptions}
      />
    </div>
  );
}
