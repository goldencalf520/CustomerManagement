"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  CustomerSummary,
  MonthlyTrendPoint,
  SourceChannelStat,
} from "@/lib/data";
import {
  formatCurrency,
  formatMonth,
  sourceChannelColor,
  sourceChannelLabel,
} from "@/lib/utils";
import AnalyticsStatCard from "./AnalyticsStatCard";
import DonutChart from "./DonutChart";

export default function CostAnalysisPanel({
  customers,
  sourceStats,
  monthlyTrend,
}: {
  customers: CustomerSummary[];
  sourceStats: SourceChannelStat[];
  monthlyTrend: MonthlyTrendPoint[];
}) {
  const totalRevenue = customers.reduce((sum, c) => sum + c.totalRevenue, 0);
  const totalCost = customers.reduce((sum, c) => sum + c.totalCost, 0);
  const costRatio = totalRevenue > 0 ? (totalCost / totalRevenue) * 100 : 0;
  const averageCost = customers.length > 0 ? totalCost / customers.length : 0;

  const topCostCustomers = [...customers]
    .filter((c) => c.totalCost > 0)
    .sort((a, b) => b.totalCost - a.totalCost)
    .slice(0, 6)
    .map((c) => ({
      name: c.name.length > 8 ? `${c.name.slice(0, 8)}…` : c.name,
      cost: c.totalCost,
    }));

  const channelCostData = sourceStats
    .map((item) => ({
      name: sourceChannelLabel(item.channel),
      value: item.totalCost,
      color: sourceChannelColor(item.channel),
    }))
    .filter((item) => item.value > 0);

  const trendData = monthlyTrend.map((item) => ({
    ...item,
    label: formatMonth(item.month),
  }));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <AnalyticsStatCard
          label="总成本"
          value={formatCurrency(totalCost)}
          color="text-amber-600"
          hint="全部客户累计成本"
        />
        <AnalyticsStatCard
          label="成本收入比"
          value={`${costRatio.toFixed(1)}%`}
          color="text-indigo-600"
          hint="总成本 ÷ 总收入"
        />
        <AnalyticsStatCard
          label="客户平均成本"
          value={formatCurrency(averageCost)}
          color="text-gray-900"
          hint={`${customers.length} 位客户的平均值`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <div className="mb-2">
            <h2 className="text-lg font-semibold text-gray-900">
              成本最高的客户
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              按累计成本排序，展示前 6 位客户。
            </p>
          </div>
          {topCostCustomers.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-gray-400">
              暂无成本数据。
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topCostCustomers}
                  layout="vertical"
                  margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#f1f5f9"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value: number) =>
                      `${Math.round(value / 1000)}k`
                    }
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={96}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip
                    formatter={(value: number) => [
                      formatCurrency(value),
                      "成本",
                    ]}
                  />
                  <Bar
                    dataKey="cost"
                    name="成本"
                    fill="#f59e0b"
                    radius={[0, 4, 4, 0]}
                    barSize={18}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="card p-6">
          <div className="mb-2">
            <h2 className="text-lg font-semibold text-gray-900">
              成本渠道分布
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              各来源渠道累计成本占全部成本的比例。
            </p>
          </div>
          <DonutChart
            data={channelCostData}
            totalLabel="渠道成本"
            formatValue={formatCurrency}
            emptyText="暂无渠道成本数据。"
          />
        </section>
      </div>

      <section className="card p-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-gray-900">
            月度收入与成本趋势
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            按月汇总全部客户的收入、成本与净利润。
          </p>
        </div>
        {trendData.length === 0 ? (
          <div className="flex h-72 items-center justify-center text-sm text-gray-400">
            暂无月度财务数据。
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={trendData}
                margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis
                  tick={{ fontSize: 12 }}
                  tickFormatter={(value: number) =>
                    `${Math.round(value / 10000)}万`
                  }
                />
                <Tooltip
                  formatter={(value: number, name: string) => [
                    formatCurrency(value),
                    name,
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name="收入"
                  stroke="#4f46e5"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="cost"
                  name="成本"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="profit"
                  name="净利润"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
