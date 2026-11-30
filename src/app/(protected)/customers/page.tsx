import Link from "next/link";
import { getCustomers } from "@/lib/data";
import { formatCurrency } from "@/lib/utils";
import StatusBadge from "@/components/StatusBadge";
import SourceChannelBadge from "@/components/SourceChannelBadge";
import SetupNotice from "@/components/SetupNotice";
import DemoSeedButton from "@/components/DemoSeedButton";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  let customers;
  try {
    customers = await getCustomers();
  } catch (err) {
    return <SetupNotice error={err instanceof Error ? err.message : String(err)} />;
  }

  const totalRevenue = customers.reduce((s, c) => s + c.totalRevenue, 0);
  const totalCost = customers.reduce((s, c) => s + c.totalCost, 0);
  const totalProfit = totalRevenue - totalCost;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">客户列表</h1>
          <p className="text-sm text-gray-500">
            共 {customers.length} 位客户
          </p>
        </div>
        <Link href="/customers/new" className="btn-primary">
          + 新建客户
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="总收入" value={formatCurrency(totalRevenue)} color="text-brand" />
        <StatCard label="总成本" value={formatCurrency(totalCost)} color="text-amber-600" />
        <StatCard
          label="净利润"
          value={formatCurrency(totalProfit)}
          color={totalProfit >= 0 ? "text-emerald-600" : "text-red-600"}
        />
      </div>

      {customers.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-gray-500">还没有客户。</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <Link href="/customers/new" className="btn-primary">
              创建第一位客户
            </Link>
            <DemoSeedButton />
          </div>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500">
              <tr>
                <th className="px-4 py-3 font-medium">客户</th>
                <th className="px-4 py-3 font-medium">状态</th>
                <th className="px-4 py-3 font-medium">来源渠道</th>
                <th className="px-4 py-3 font-medium">收入</th>
                <th className="px-4 py-3 font-medium">成本</th>
                <th className="px-4 py-3 font-medium">净利润</th>
                <th className="px-4 py-3 font-medium">产品链接</th>
                <th className="px-4 py-3 font-medium text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr
                  key={c.id}
                  className="border-t border-gray-100 hover:bg-gray-50"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/customers/${c.id}`}
                      className="font-medium text-gray-900 hover:text-brand"
                    >
                      {c.name}
                    </Link>
                    {c.company && (
                      <div className="text-xs text-gray-400">{c.company}</div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="px-4 py-3">
                    <SourceChannelBadge channel={c.sourceChannel} />
                  </td>
                  <td className="px-4 py-3 text-brand">
                    {formatCurrency(c.totalRevenue)}
                  </td>
                  <td className="px-4 py-3 text-amber-600">
                    {formatCurrency(c.totalCost)}
                  </td>
                  <td
                    className={`px-4 py-3 font-medium ${
                      c.netProfit >= 0 ? "text-emerald-600" : "text-red-600"
                    }`}
                  >
                    {formatCurrency(c.netProfit)}
                  </td>
                  <td className="px-4 py-3">
                    {c.productUrl ? (
                      <a
                        href={c.productUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand hover:underline"
                      >
                        查看 ↗
                      </a>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/customers/${c.id}/edit`}
                      className="text-brand hover:text-brand-dark hover:underline font-medium"
                    >
                      编辑
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="card p-5">
      <div className="text-sm text-gray-500">{label}</div>
      <div className={`mt-1 text-2xl font-bold ${color}`}>{value}</div>
    </div>
  );
}
