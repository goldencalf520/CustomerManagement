import Link from "next/link";
import { notFound } from "next/navigation";
import { getCustomerById } from "@/lib/data";
import { updateCustomer } from "@/lib/actions";
import CustomerForm from "@/components/CustomerForm";

export const dynamic = "force-dynamic";

export default async function EditCustomerPage({
  params,
}: {
  params: { id: string };
}) {
  const id = Number(params.id);
  if (Number.isNaN(id)) notFound();

  const customer = await getCustomerById(id);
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
      <CustomerForm action={action} customer={customer} submitLabel="保存修改" />
    </div>
  );
}
