"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

export type DonutDatum = {
  name: string;
  value: number;
  color: string;
};

type Props = {
  data: DonutDatum[];
  totalLabel: string;
  formatValue?: (value: number) => string;
  emptyText?: string;
};

/**
 * 环形图 + 右侧明细列表。
 * 不在扇区上直接画标签，避免小占比扇区的文字互相重叠；
 * 占比和数值统一放到图例列表中展示，鼠标悬停仍可看 Tooltip。
 */
export default function DonutChart({
  data,
  totalLabel,
  formatValue = (value) => String(value),
  emptyText = "暂无数据。",
}: Props) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  if (!data.length || total <= 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-gray-400">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
      <div className="relative h-64 w-full lg:w-1/2">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={58}
              outerRadius={92}
              paddingAngle={2}
              stroke="none"
              isAnimationActive={false}
            >
              {data.map((item) => (
                <Cell key={item.name} fill={item.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number, name: string) => [
                formatValue(value),
                name,
              ]}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xs text-gray-400">{totalLabel}</span>
          <span className="mt-0.5 text-xl font-bold text-gray-900">
            {formatValue(total)}
          </span>
        </div>
      </div>

      <ul className="w-full space-y-2.5 lg:w-1/2">
        {data.map((item) => {
          const percent = (item.value / total) * 100;
          return (
            <li
              key={item.name}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate text-gray-600">{item.name}</span>
              </span>
              <span className="shrink-0 whitespace-nowrap text-gray-500">
                {formatValue(item.value)}
                <span className="ml-1 text-xs text-gray-400">
                  {percent.toFixed(0)}%
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
