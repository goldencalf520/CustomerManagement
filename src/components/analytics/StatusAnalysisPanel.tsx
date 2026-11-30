"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { StatusStat } from "@/lib/data";
import { formatCurrency, statusLabel } from "@/lib/utils";
import AnalyticsStatCard from "./AnalyticsStatCard";
import DonutChart from "./DonutChart";

const STATUS_ORDER = ["lead", "active", "inactive"];

const STATUS_COLORS: Record<string, string> = {
  lead: "#f59e0b",
  active: "#10b981",
  inactive: "#9ca3af",
};

export default function StatusAnalysisPanel({
  stats,
}: {
  stats: StatusStat[];
}) {
  const ordered = [...stats].sort((a, b) => {
    const ai = STATUS_ORDER.indexOf(a.status);
    const bi = STATUS_ORDER.indexOf(b.status);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });

  const totalCustomers = ordered.reduce((sum, item) => sum + item.count, 0);
  const active = ordered.find((item) => item.status === "active");
  const inactive = ordered.find((item) => item.status === "inactive");
  const activeRate = totalCustomers > 0 ? (active?.count ?? 0) / totalCustomers * 100 : 0;
  const churnRate = totalCustomers > 0 ? (inactive?.count ?? 0) / totalCustomers * 100 : 0;

  const donutData = ordered.map((item) => ({
    name: statusLabel(item.status),
    value: item.count,
    color: STATUS_COLORS[item.status] ?? "#6b7280",
  }));

  const barData = ordered.map((item) => ({
    name: statusLabel(item.status),
    revenue: item.totalRevenue,
    cost: item.totalCost,
    profit: item.netProfit,
  }));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <AnalyticsStatCard
          label="客户总数"
          value={`${totalCustomers} 位`}
          hint="全部状态客户"
        />
        <AnalyticsStatCard
          label="合作中"
          value={`${active?.count ?? 0} 位`}
          color="text-emerald-600"
          hint={`占客户总数 ${activeRate.toFixed(0)}%`}
        />
        <AnalyticsStatCard
          label="已流失"
          value={`${inactive?.count ?? 0} 位`}
          color="text-gray-500"
          hint={`流失率 ${churnRate.toFixed(0)}%`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <div className="mb-2">
            <h2 className="text-lg font-semibold text-gray-900">状态分布</h2>
            <p className="mt-1 text-sm text-gray-500">
              按客户状态统计数量占比。
            </p>
          </div>
          <DonutChart
            data={donutData}
            totalLabel="客户总数"
            formatValue={(value) => `${value} 位`}
            emptyText="暂无客户状态数据。"
          />
        </section>

        <section className="card p-6">
          <div className="mb-2">
            <h2 className="text-lg font-semibold text-gray-900">
              各状态收支对比
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              对比不同客户状态的收入、成本与净利润。
            </p>
          </div>
          {barData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-gray-400">
              暂无客户状态数据。
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={barData}
                  margin={{ top: 8, right: 8, left: 0, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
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
                  <Bar dataKey="revenue" name="收入" fill="#4f46e5" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="cost" name="成本" fill="#f59e0b" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="profit" name="净利润" fill="#10b981" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      <section className="card p-6">
        <div className="mb-3">
          <h2 className="text-lg font-semibold text-gray-900">状态明细</h2>
          <p className="mt-1 text-sm text-gray-500">
            各状态客户数量与累计收支。
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-gray-500">
                <th className="py-2 pr-3 font-medium">状态</th>
                <th className="py-2 pr-3 font-medium">客户数</th>
                <th className="py-2 pr-3 font-medium">收入</th>
                <th className="py-2 pr-3 font-medium">成本</th>
                <th className="py-2 font-medium">净利润</th>
              </tr>
            </thead>
            <tbody>
              {ordered.map((item) => (
                <tr key={item.status} className="border-b border-gray-50">
                  <td className="py-2.5 pr-3">
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            STATUS_COLORS[item.status] ?? "#6b7280",
                        }}
                      />
                      <span className="text-gray-700">
                        {statusLabel(item.status)}
                      </span>
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-gray-600">{item.count}</td>
                  <td className="py-2.5 pr-3 text-gray-600">
                    {formatCurrency(item.totalRevenue)}
                  </td>
                  <td className="py-2.5 pr-3 text-gray-600">
                    {formatCurrency(item.totalCost)}
                  </td>
                  <td className="py-2.5 font-medium text-gray-900">
                    {formatCurrency(item.netProfit)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
