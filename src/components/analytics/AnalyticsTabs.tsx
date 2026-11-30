"use client";

import { useState } from "react";
import type {
  CustomerSummary,
  MonthlyTrendPoint,
  SourceChannelStat,
  StatusStat,
} from "@/lib/data";
import CostAnalysisPanel from "./CostAnalysisPanel";
import SourceAnalysisPanel from "./SourceAnalysisPanel";
import StatusAnalysisPanel from "./StatusAnalysisPanel";

type TabKey = "source" | "cost" | "status";

const TABS: { key: TabKey; label: string }[] = [
  { key: "source", label: "来源分析" },
  { key: "cost", label: "成本分析" },
  { key: "status", label: "状态分析" },
];

export default function AnalyticsTabs({
  sourceStats,
  customers,
  monthlyTrend,
  statusStats,
}: {
  sourceStats: SourceChannelStat[];
  customers: CustomerSummary[];
  monthlyTrend: MonthlyTrendPoint[];
  statusStats: StatusStat[];
}) {
  const [activeTab, setActiveTab] = useState<TabKey>("source");

  return (
    <div className="space-y-6">
      <div
        className="flex flex-wrap gap-2 rounded-xl border border-gray-200 bg-white p-2"
        role="tablist"
        aria-label="数据分析维度"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                active
                  ? "bg-brand text-white shadow-sm"
                  : "text-gray-600 hover:bg-gray-50 hover:text-brand"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel">
        {activeTab === "source" && (
          <SourceAnalysisPanel stats={sourceStats} />
        )}
        {activeTab === "cost" && (
          <CostAnalysisPanel
            customers={customers}
            sourceStats={sourceStats}
            monthlyTrend={monthlyTrend}
          />
        )}
        {activeTab === "status" && (
          <StatusAnalysisPanel stats={statusStats} />
        )}
      </div>
    </div>
  );
}
