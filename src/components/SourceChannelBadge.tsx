import { sourceChannelLabel, sourceChannelColor } from "@/lib/utils";

/**
 * 客户来源渠道标签，使用渠道配色的浅底圆角徽章展示。
 */
export default function SourceChannelBadge({
  channel,
}: {
  channel: string | null | undefined;
}) {
  const color = sourceChannelColor(channel);
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
      style={{ backgroundColor: `${color}1a`, color }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: color }}
      />
      {sourceChannelLabel(channel)}
    </span>
  );
}
