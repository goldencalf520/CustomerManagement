import Link from "next/link";
import { notFound } from "next/navigation";
import { getCustomerById, getCustomerOptions } from "@/lib/data";
import { updateCustomer } from "@/lib/actions";
import CustomerForm from "@/components/CustomerForm";

export const dynamic = "force-dynamic";

export default async function EditCustomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (Number.isNaN(id)) notFound();

  const [customer, referrerOptions] = await Promise.all([
    getCustomerById(id),
    // 排除客户自身，避免把自己设为上线。
    getCustomerOptions(id),
  ]);
  if (!customer) notFound();

  const action = updateCustomer.bind(null, id);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/customers/${id}`}
          className="text-sm text-gray-500 hover:text-brand"
        >
          ← 返回客户详情
        </Link>
        <h1 className="mt-2 text-2xl font-bold">编辑客户</h1>
      </div>
      <CustomerForm
        action={action}
        customer={customer}
        submitLabel="保存修改"
        referrerOptions={referrerOptions}
      />
    </div>
  );
}
