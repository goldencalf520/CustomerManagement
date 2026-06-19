import Link from "next/link";
import { getSourceChannelStats } from "@/lib/data";
import { formatCurrency } from "@/lib/utils";
import SourceChannelBadge from "@/components/SourceChannelBadge";
import SourceChannelChart from "@/components/SourceChannelChart";
import SetupNotice from "@/components/SetupNotice";

export const dynamic = "force-dynamic";

export default async function SourcesPage() {
  let stats;
  try {
    stats = await getSourceChannelStats();
  } catch (err) {
    return (
      <SetupNotice error={err instanceof Error ? err.message : String(err)} />
    );
  }

  // 按客户数量从多到少排序，便于直观对比各渠道获客能力。
  const sorted = [...stats].sort((a, b) => b.count - a.count);

  const totalCustomers = stats.reduce((s, c) => s + c.count, 0);
  const totalProfit = stats.reduce((s, c) => s + c.netProfit, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">客户来源渠道分析</h1>
          <p className="text-sm text-gray-500">
            统计不同渠道带来的客户数量与净利润，评估各获客方式的效果。
          </p>
        </div>
        <Link href="/customers" className="btn-secondary">
          返回客户列表
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="客户总数"
          value={String(totalCustomers)}
          color="text-brand"
        />
        <StatCard
          label="来源渠道数"
          value={String(stats.length)}
          color="text-amber-600"
        />
        <StatCard
          label="合计净利润"
          value={formatCurrency(totalProfit)}
          color={totalProfit >= 0 ? "text-emerald-600" : "text-red-600"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="mb-4 text-base font-semibold">渠道占比</h2>
          <SourceChannelChart stats={stats} />
        </section>

        <section className="card overflow-hidden p-6">
          <h2 className="mb-4 text-base font-semibold">渠道明细</h2>
          {sorted.length === 0 ? (
            <p className="text-sm text-gray-400">暂无数据。</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-gray-500">
                  <tr className="border-b border-gray-200">
                    <th className="py-2 font-medium">渠道</th>
                    <th className="py-2 font-medium">客户数</th>
                    <th className="py-2 font-medium">占比</th>
                    <th className="py-2 text-right font-medium">净利润</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((s) => {
                    const pct =
                      totalCustomers > 0
                        ? Math.round((s.count / totalCustomers) * 100)
                        : 0;
                    return (
                      <tr
                        key={s.channel ?? "none"}
                        className="border-b border-gray-100"
                      >
                        <td className="py-2">
                          <SourceChannelBadge channel={s.channel} />
                        </td>
                        <td className="py-2">{s.count}</td>
                        <td className="py-2 text-gray-500">{pct}%</td>
                        <td
                          className={`py-2 text-right font-medium ${
                            s.netProfit >= 0
                              ? "text-emerald-600"
                              : "text-red-600"
                          }`}
                        >
                          {formatCurrency(s.netProfit)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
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
