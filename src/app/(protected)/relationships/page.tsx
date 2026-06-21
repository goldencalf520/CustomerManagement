import Link from "next/link";
import { getRelationshipGraph } from "@/lib/data";
import RelationshipTree from "@/components/RelationshipTree";
import SetupNotice from "@/components/SetupNotice";

export const dynamic = "force-dynamic";

export default async function RelationshipsPage() {
  let nodes;
  try {
    nodes = await getRelationshipGraph();
  } catch (err) {
    return (
      <SetupNotice error={err instanceof Error ? err.message : String(err)} />
    );
  }

  const total = nodes.length;
  const developers = nodes.filter((n) => n.directReferrals > 0).length;
  const referred = nodes.filter((n) => n.referrerId !== null).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">客户关系链图</h1>
          <p className="text-sm text-gray-500">
            展示每位客户由谁发展而来，理清经销 / 转介绍的层级关系。
          </p>
        </div>
        <Link href="/customers" className="btn-secondary">
          返回客户列表
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="客户总数" value={total} color="text-brand" />
        <StatCard
          label="发展过下线的客户"
          value={developers}
          color="text-emerald-600"
        />
        <StatCard label="由转介绍而来" value={referred} color="text-amber-600" />
      </div>

      <section className="card p-6">
        <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            合作中
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            潜在客户
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-gray-400" />
            已流失
          </span>
        </div>
        <RelationshipTree nodes={nodes} />
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="card p-5">
      <div className="text-sm text-gray-500">{label}</div>
      <div className={`mt-1 text-2xl font-bold ${color}`}>{value}</div>
    </div>
  );
}
