import Link from "next/link";
import { getDataStats } from "@/lib/data";
import DataTransferPanel from "@/components/DataTransferPanel";
import DemoSeedButton from "@/components/DemoSeedButton";
import SetupNotice from "@/components/SetupNotice";

export const dynamic = "force-dynamic";

const SAMPLE_JSON = `{
  "version": 1,
  "customers": [
    {
      "id": 1,
      "name": "示例客户",
      "company": "示例公司",
      "status": "active",
      "sourceChannel": "referral",
      "referrerId": null,
      "finance": [
        { "date": "2026-01-15", "revenue": 10000, "cost": 4000 }
      ]
    }
  ]
}`;

export default async function DataPage() {
  let stats;
  try {
    stats = await getDataStats();
  } catch (err) {
    return (
      <SetupNotice error={err instanceof Error ? err.message : String(err)} />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">数据管理</h1>
        <p className="text-sm text-gray-500">
          新建客户，或通过 JSON 文件备份、恢复与批量导入数据。
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="客户总数" value={stats.customers.toString()} />
        <StatCard label="财务记录" value={stats.finance.toString()} />
        <StatCard label="导入 / 导出格式" value="JSON v1" />
      </div>

      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold">数据新建</h2>
            <p className="mt-1 text-sm text-gray-500">
              创建客户后再到详情页补充月度收入与成本。
            </p>
          </div>
          <Link href="/customers/new" className="btn-primary">
            + 新建客户
          </Link>
        </div>
      </section>

      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold">演示数据</h2>
            <p className="mt-1 text-sm text-gray-500">
              在客户表为空时写入 10 位示例客户及其 2026 年 1–10 月收支；
              已有客户数据时会跳过，不会覆盖现有记录。
            </p>
          </div>
          <DemoSeedButton />
        </div>
      </section>

      <section className="card p-6">
        <h2 className="text-base font-semibold">数据导入 / 导出</h2>
        <p className="mt-1 text-sm text-gray-500">
          导出包含全部客户及其月度收支；导入采用追加模式，不会删除已有数据。
          文件内的推荐人关系会按新客户 ID 自动重建。
        </p>
        <div className="mt-4">
          <DataTransferPanel />
        </div>
      </section>

      <section className="card p-6">
        <h2 className="text-base font-semibold">JSON 格式</h2>
        <p className="mt-1 text-sm text-gray-500">
          顶层可以是 <code className="rounded bg-gray-100 px-1">{"{ customers: [...] }"}</code>
          ，也可以直接是客户数组。只有 <code className="rounded bg-gray-100 px-1">name</code>
          为必填字段，其余字段可省略。
        </p>
        <pre className="mt-4 overflow-x-auto rounded-lg bg-gray-50 p-4 text-xs text-gray-700">
          {SAMPLE_JSON}
        </pre>
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-5">
      <div className="text-sm text-gray-500">{label}</div>
      <div className="mt-1 text-2xl font-bold text-brand">{value}</div>
    </div>
  );
}
