import Link from "next/link";
import {
  getCustomers,
  getMonthlyFinanceTrend,
  getSourceChannelStats,
  getStatusStats,
} from "@/lib/data";
import AnalyticsTabs from "@/components/analytics/AnalyticsTabs";
import SetupNotice from "@/components/SetupNotice";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  let sourceStats;
  let customers;
  let monthlyTrend;
  let statusStats;

  try {
    [sourceStats, customers, monthlyTrend, statusStats] = await Promise.all([
      getSourceChannelStats(),
      getCustomers(),
      getMonthlyFinanceTrend(),
      getStatusStats(),
    ]);
  } catch (err) {
    return (
      <SetupNotice error={err instanceof Error ? err.message : String(err)} />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">数据分析</h1>
          <p className="text-sm text-gray-500">
            从来源、成本、状态三个维度分析客户结构与经营表现。
          </p>
        </div>
        <Link href="/customers" className="btn-secondary">
          返回客户列表
        </Link>
      </div>

      <AnalyticsTabs
        sourceStats={sourceStats}
        customers={customers}
        monthlyTrend={monthlyTrend}
        statusStats={statusStats}
      />
    </div>
  );
}
