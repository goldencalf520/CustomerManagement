"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Message = { type: "ok" | "error"; text: string };

type DemoResponse = {
  ok?: boolean;
  error?: string;
  seeded?: boolean;
  reason?: string;
  customers?: number;
};

/**
 * 「载入演示数据」按钮。
 * 调用 POST /api/data/demo：表为空时写入 10 位示例客户，已有数据时跳过。
 */
export default function DemoSeedButton({
  label = "载入演示数据",
}: {
  label?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  async function handleClick() {
    setPending(true);
    setMessage(null);

    try {
      const response = await fetch("/api/data/demo", { method: "POST" });
      const data = (await response.json().catch(() => ({}))) as DemoResponse;

      if (!response.ok || data.ok === false) {
        throw new Error(data.error || `载入失败（HTTP ${response.status}）`);
      }

      if (data.seeded) {
        setMessage({
          type: "ok",
          text: `已写入 ${data.customers ?? 0} 位演示客户`,
        });
        router.refresh();
      } else {
        setMessage({
          type: "ok",
          text: data.reason || "已有客户数据，跳过演示数据写入",
        });
      }
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "载入演示数据失败",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        className="btn-secondary disabled:cursor-not-allowed disabled:opacity-50"
        disabled={pending}
        onClick={handleClick}
      >
        {pending ? "正在写入..." : label}
      </button>
      {message && (
        <div
          className={`rounded-lg p-3 text-sm ${
            message.type === "ok"
              ? "bg-emerald-50 text-emerald-700"
              : "bg-red-50 text-red-600"
          }`}
        >
          {message.text}
        </div>
      )}
    </div>
  );
}
