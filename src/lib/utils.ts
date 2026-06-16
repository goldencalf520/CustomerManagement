export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export function formatMonth(month: string): string {
  // 2026-06 -> 2026年6月
  const [y, m] = month.split("-");
  if (!y || !m) return month;
  return `${y}年${Number(m)}月`;
}

export const STATUS_LABELS: Record<string, string> = {
  lead: "潜在客户",
  active: "合作中",
  inactive: "已流失",
};

export const STATUS_STYLES: Record<string, string> = {
  lead: "bg-amber-100 text-amber-800",
  active: "bg-emerald-100 text-emerald-800",
  inactive: "bg-gray-200 text-gray-700",
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}
