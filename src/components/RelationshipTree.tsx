import Link from "next/link";
import type { RelationshipNode } from "@/lib/data";
import { formatCurrency, statusLabel } from "@/lib/utils";
import SourceChannelBadge from "@/components/SourceChannelBadge";

type TreeItem = RelationshipNode & { children: TreeItem[] };

/**
 * 将扁平的客户关系节点构建成树。
 * 根节点：没有上线（referrerId 为空），或其上线不在当前集合中（防止悬挂引用）。
 */
function buildForest(nodes: RelationshipNode[]): TreeItem[] {
  const map = new Map<number, TreeItem>();
  nodes.forEach((n) => map.set(n.id, { ...n, children: [] }));

  const roots: TreeItem[] = [];
  map.forEach((item) => {
    const parent =
      item.referrerId !== null ? map.get(item.referrerId) : undefined;
    if (parent) {
      parent.children.push(item);
    } else {
      roots.push(item);
    }
  });

  return roots;
}

function statusDotColor(status: string): string {
  if (status === "active") return "bg-emerald-500";
  if (status === "inactive") return "bg-gray-400";
  return "bg-amber-500";
}

function TreeBranch({ item, depth }: { item: TreeItem; depth: number }) {
  return (
    <li className="relative">
      {/* 层级连接线 */}
      {depth > 0 && (
        <span
          aria-hidden
          className="absolute -left-4 top-5 h-px w-4 bg-gray-200"
        />
      )}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2">
        <span className={`h-2 w-2 rounded-full ${statusDotColor(item.status)}`} />
        <Link
          href={`/customers/${item.id}`}
          className="font-medium text-gray-900 hover:text-brand"
        >
          {item.name}
        </Link>
        {item.company && (
          <span className="text-xs text-gray-400">{item.company}</span>
        )}
        <SourceChannelBadge channel={item.sourceChannel} />
        <span className="text-xs text-gray-400">·</span>
        <span className="text-xs text-gray-500">{statusLabel(item.status)}</span>
        {item.directReferrals > 0 && (
          <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand">
            发展下线 {item.directReferrals}
          </span>
        )}
        <span
          className={`ml-auto text-xs font-medium ${
            item.netProfit >= 0 ? "text-emerald-600" : "text-red-600"
          }`}
        >
          净利润 {formatCurrency(item.netProfit)}
        </span>
      </div>

      {item.children.length > 0 && (
        <ul className="relative ml-4 mt-2 space-y-2 border-l border-gray-200 pl-4">
          {item.children.map((child) => (
            <TreeBranch key={child.id} item={child} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

/**
 * 客户关系链图：以树状结构展示「谁由谁发展而来」。
 */
export default function RelationshipTree({
  nodes,
}: {
  nodes: RelationshipNode[];
}) {
  const forest = buildForest(nodes);

  if (forest.length === 0) {
    return (
      <p className="text-sm text-gray-400">
        暂无客户数据，去创建客户并标注推荐人后即可生成关系链图。
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {forest.map((root) => (
        <TreeBranch key={root.id} item={root} depth={0} />
      ))}
    </ul>
  );
}
