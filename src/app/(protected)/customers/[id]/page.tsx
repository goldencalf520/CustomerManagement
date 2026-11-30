import Link from "next/link";
import { notFound } from "next/navigation";
import { getCustomerById } from "@/lib/data";
import { deleteCustomer } from "@/lib/actions";
import { formatCurrency } from "@/lib/utils";
import StatusBadge from "@/components/StatusBadge";
import SourceChannelBadge from "@/components/SourceChannelBadge";
import FinanceChart from "@/components/FinanceChart";
import MonthlyFinancePanel from "@/components/MonthlyFinancePanel";
import ConfirmButton from "@/components/ConfirmButton";

export const dynamic = "force-dynamic";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (Number.isNaN(id)) notFound();

  const customer = await getCustomerById(id);
  if (!customer) notFound();

  const del = deleteCustomer.bind(null, id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/customers"
            className="text-sm text-gray-500 hover:text-brand"
          >
            ← 返回客户列表
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold">{customer.name}</h1>
            <StatusBadge status={customer.status} />
            <SourceChannelBadge channel={customer.sourceChannel} />
          </div>
          {customer.company && (
            <p className="text-sm text-gray-500">{customer.company}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/customers/${id}/edit`} className="btn-secondary">
            编辑
          </Link>
          <ConfirmButton
            action={del}
            confirmText={`确定删除客户「${customer.name}」吗？此操作将一并删除其所有财务记录。`}
          >
            删除
          </ConfirmButton>
        </div>
      </div>

      {/* 用户画像 */}
      <section className="card p-6">
        <h2 className="mb-4 text-base font-semibold">用户画像</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Metric
            label="带来的利润（净）"
            value={formatCurrency(customer.netProfit)}
            color={customer.netProfit >= 0 ? "text-emerald-600" : "text-red-600"}
          />
          <Metric
            label="消耗的成本"
            value={formatCurrency(customer.totalCost)}
            color="text-amber-600"
          />
          <Metric
            label="累计收入"
            value={formatCurrency(customer.totalRevenue)}
            color="text-brand"
          />
        </div>

        <div className="mt-6 space-y-4">
          <div>
            <div className="label">实际需求</div>
            <p className="whitespace-pre-wrap text-sm text-gray-700">
              {customer.actualNeeds || "—"}
            </p>
          </div>
          {customer.notes && (
            <div>
              <div className="label">备注</div>
              <p className="whitespace-pre-wrap text-sm text-gray-700">
                {customer.notes}
              </p>
            </div>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* 联系方式 & 产品成果 */}
        <section className="card space-y-4 p-6">
          <h2 className="text-base font-semibold">联系方式 & 产品成果</h2>
          <InfoRow label="邮箱" value={customer.email} />
          <InfoRow label="电话" value={customer.phone} />
          <div>
            <div className="label">产品成果链接</div>
            {customer.productUrl ? (
              <a
                href={customer.productUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="break-all text-sm text-brand hover:underline"
              >
                {customer.productUrl} ↗
              </a>
            ) : (
              <span className="text-sm text-gray-400">未绑定</span>
            )}
          </div>
        </section>

        {/* 月度收支图表 */}
        <section className="card p-6 lg:col-span-2">
          <h2 className="mb-4 text-base font-semibold">每月收入与支出</h2>
          <FinanceChart data={customer.finance} />
        </section>
      </div>

      {/* 客户关系链 */}
      <section className="card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">客户关系链</h2>
          <Link
            href="/relationships"
            className="text-sm text-gray-500 hover:text-brand"
          >
            查看完整关系链图 →
          </Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <div className="label">由谁发展而来（上线 / 推荐人）</div>
            {customer.referrer ? (
              <Link
                href={`/customers/${customer.referrer.id}`}
                className="mt-1 inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm hover:border-brand hover:text-brand"
              >
                <span className="font-medium">{customer.referrer.name}</span>
                {customer.referrer.company && (
                  <span className="text-xs text-gray-400">
                    {customer.referrer.company}
                  </span>
                )}
              </Link>
            ) : (
              <p className="mt-1 text-sm text-gray-400">自主开发，无上线</p>
            )}
          </div>
          <div>
            <div className="label">
              发展的下线客户（{customer.referrals.length}）
            </div>
            {customer.referrals.length > 0 ? (
              <ul className="mt-1 space-y-2">
                {customer.referrals.map((r) => (
                  <li key={r.id}>
                    <Link
                      href={`/customers/${r.id}`}
                      className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm hover:border-brand hover:text-brand"
                    >
                      <span className="font-medium">{r.name}</span>
                      <StatusBadge status={r.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-gray-400">暂无下线客户</p>
            )}
          </div>
        </div>
      </section>

      {/* 月度收支管理 */}
      <section className="card p-6">
        <h2 className="mb-4 text-base font-semibold">月度收支管理</h2>
        <MonthlyFinancePanel customerId={id} finance={customer.finance} />
      </section>
    </div>
  );
}

function Metric({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="rounded-lg bg-gray-50 p-4">
      <div className="text-xs text-gray-500">{label}</div>
      <div className={`mt-1 text-xl font-bold ${color}`}>{value}</div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="text-sm text-gray-700">{value || "—"}</div>
    </div>
  );
}
