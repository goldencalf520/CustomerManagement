"use client";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";
import type { SourceChannelStat } from "@/lib/data";
import { sourceChannelLabel, sourceChannelColor } from "@/lib/utils";

/**
 * 客户来源渠道占比饼图：按各渠道的客户数量展示分布。
 */
export default function SourceChannelChart({
  stats,
}: {
  stats: SourceChannelStat[];
}) {
  if (!stats.length) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-gray-400">
        暂无来源渠道数据。
      </div>
    );
  }

  const data = stats.map((s) => ({
    name: sourceChannelLabel(s.channel),
    value: s.count,
    color: sourceChannelColor(s.channel),
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius={90}
            label={(entry) => `${entry.name} (${entry.value})`}
          >
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Pie>
          <Tooltip formatter={(value: number) => [`${value} 位客户`, "数量"]} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
