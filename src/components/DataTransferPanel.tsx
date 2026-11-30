"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Message = { type: "ok" | "error"; text: string };

type ImportResponse = {
  ok?: boolean;
  error?: string;
  customers?: number;
  finance?: number;
  referrers?: number;
};

/**
 * 数据导入 / 导出操作面板。
 * 导出直接走 GET /api/data/export（浏览器下载 JSON）；
 * 导入在客户端读取文件后 POST 到 /api/data/import。
 */
export default function DataTransferPanel() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  async function handleFile(file: File) {
    setMessage(null);

    let payload: unknown;
    try {
      const text = await file.text();
      payload = JSON.parse(text);
    } catch {
      setMessage({ type: "error", text: "文件不是合法的 JSON" });
      return;
    }

    setPending(true);
    try {
      const response = await fetch("/api/data/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as ImportResponse;

      if (!response.ok || data.ok === false) {
        throw new Error(data.error || `导入失败（HTTP ${response.status}）`);
      }

      const parts = [
        `${data.customers ?? 0} 位客户`,
        `${data.finance ?? 0} 条财务记录`,
      ];
      if (data.referrers) parts.push(`重建 ${data.referrers} 条推荐关系`);

      setMessage({ type: "ok", text: `导入完成：${parts.join("、")}` });
      router.refresh();
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "导入失败，请稍后重试",
      });
    } finally {
      setPending(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <a href="/api/data/export" className="btn-secondary">
          导出 JSON
        </a>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />
        <button
          type="button"
          className="btn-secondary disabled:cursor-not-allowed disabled:opacity-50"
          disabled={pending}
          onClick={() => fileInputRef.current?.click()}
        >
          {pending ? "正在导入..." : "导入 JSON"}
        </button>
      </div>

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
