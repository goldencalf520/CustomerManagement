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

export function formatDate(dateStr: string): string {
  // 2026-06-18 -> 2026年6月18日
  const [y, m, d] = dateStr.split("-");
  if (!y || !m || !d) return dateStr;
  return `${y}年${Number(m)}月${Number(d)}日`;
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

/**
 * 客户来源渠道：标明客户通过何种方式与我建立关联。
 * 顺序即为表单下拉与分析图表的展示顺序。
 */
export const SOURCE_CHANNELS = [
  "video",
  "in_person",
  "referral",
  "social_media",
  "search",
  "ad",
  "event",
  "other",
] as const;

export type SourceChannel = (typeof SOURCE_CHANNELS)[number];

export const SOURCE_CHANNEL_LABELS: Record<string, string> = {
  video: "视频推广",
  in_person: "面对面沟通",
  referral: "客户转介绍",
  social_media: "社交媒体",
  search: "搜索引擎",
  ad: "广告投放",
  event: "线下活动",
  other: "其他",
};

// 分析图表中各渠道使用的配色。
export const SOURCE_CHANNEL_COLORS: Record<string, string> = {
  video: "#ef4444",
  in_person: "#4f46e5",
  referral: "#10b981",
  social_media: "#ec4899",
  search: "#0ea5e9",
  ad: "#f59e0b",
  event: "#8b5cf6",
  other: "#9ca3af",
};

export function sourceChannelLabel(channel: string | null | undefined): string {
  if (!channel) return "未标注";
  return SOURCE_CHANNEL_LABELS[channel] ?? channel;
}

export function sourceChannelColor(channel: string | null | undefined): string {
  if (!channel) return "#d1d5db";
  return SOURCE_CHANNEL_COLORS[channel] ?? "#9ca3af";
}
