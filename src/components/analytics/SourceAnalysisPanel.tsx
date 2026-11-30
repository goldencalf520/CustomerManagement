"use client";

import type { SourceChannelStat } from "@/lib/data";
import {
  formatCurrency,
  sourceChannelColor,
  sourceChannelLabel,
} from "@/lib/utils";
import AnalyticsStatCard from "./AnalyticsStatCard";
import DonutChart from "./DonutChart";

export default function SourceAnalysisPanel({
  stats,
}: {
  stats: SourceChannelStat[];
}) {
  const totalCustomers = stats.reduce((sum, item) => sum + item.count, 0);
  const totalProfit = stats.reduce((sum, item) => sum + item.netProfit, 0);
  const sorted = [...stats].sort((a, b) => b.count - a.count);

  const donutData = sorted.map((item) => ({
    name: sourceChannelLabel(item.channel),
    value: item.count,
    color: sourceChannelColor(item.channel),
  }));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <AnalyticsStatCard
          label="客户总数"
          value={`${totalCustomers} 位`}
          hint="已登记来源渠道的客户"
        />
        <AnalyticsStatCard
          label="来源渠道"
          value={`${stats.length} 个`}
          color="text-indigo-600"
          hint="当前有客户使用的渠道"
        />
        <AnalyticsStatCard
          label="合计净利润"
          value={formatCurrency(totalProfit)}
          color="text-emerald-600"
          hint="全部渠道累计"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <div className="mb-2">
            <h2 className="text-lg font-semibold text-gray-900">渠道占比</h2>
            <p className="mt-1 text-sm text-gray-500">
              环形图展示各来源渠道的客户数量占比。
            </p>
          </div>
          <DonutChart
            data={donutData}
            totalLabel="客户总数"
            formatValue={(value) => `${value} 位`}
            emptyText="暂无来源渠道数据。"
          />
        </section>

        <section className="card p-6">
          <div className="mb-2">
            <h2 className="text-lg font-semibold text-gray-900">渠道明细</h2>
            <p className="mt-1 text-sm text-gray-500">
              各渠道的客户数量、占比与累计净利润。
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-gray-500">
                  <th className="py-2 pr-3 font-medium">渠道</th>
                  <th className="py-2 pr-3 font-medium">客户数</th>
                  <th className="py-2 pr-3 font-medium">占比</th>
                  <th className="py-2 font-medium">净利润</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((item) => {
                  const percent =
                    totalCustomers > 0
                      ? (item.count / totalCustomers) * 100
                      : 0;
                  return (
                    <tr key={item.channel} className="border-b border-gray-50">
                      <td className="py-2.5 pr-3">
                        <span className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{
                              backgroundColor: sourceChannelColor(
                                item.channel
                              ),
                            }}
                          />
                          <span className="text-gray-700">
                            {sourceChannelLabel(item.channel)}
                          </span>
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-gray-600">
                        {item.count}
                      </td>
                      <td className="py-2.5 pr-3 text-gray-600">
                        {percent.toFixed(0)}%
                      </td>
                      <td className="py-2.5 font-medium text-gray-900">
                        {formatCurrency(item.netProfit)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
