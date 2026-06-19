"use client";

import { useTransition, useState, useRef } from "react";
import { upsertMonthlyFinance, deleteMonthlyFinance } from "@/lib/actions";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { MonthlyPoint } from "@/lib/data";
import ConfirmButton from "./ConfirmButton";

type Props = {
  customerId: number;
  finance: MonthlyPoint[];
};

/**
 * 收支管理：添加 / 更新某天数据，并以表格列出已有记录。
 * 转换为客户端组件，加入防重复点击及提交成功的输入框复位功能。
 */
export default function MonthlyFinancePanel({ customerId, finance }: Props) {
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const defaultDate = new Date().toISOString().slice(0, 10);

  const handleSubmit = (formData: FormData) => {
    setErrorMsg(null);
    const date = formData.get("date")?.toString().trim();
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setErrorMsg("日期格式应为 YYYY-MM-DD");
      return;
    }

    startTransition(async () => {
      try {
        await upsertMonthlyFinance(customerId, formData);
        // 提交成功后复位收入和成本输入框
        if (formRef.current) {
          const revenueInput = formRef.current.querySelector("#revenue") as HTMLInputElement;
          const costInput = formRef.current.querySelector("#cost") as HTMLInputElement;
          if (revenueInput) revenueInput.value = "0";
          if (costInput) costInput.value = "0";
        }
      } catch (err: any) {
        setErrorMsg(err.message || "保存失败，请稍后重试");
      }
    });
  };

  return (
    <div className="space-y-4">
      {errorMsg && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          ⚠️ {errorMsg}
        </div>
      )}

      <form
        ref={formRef}
        action={handleSubmit}
        className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]"
      >
        <div>
          <label className="label" htmlFor="date">
            日期
          </label>
          <input
            id="date"
            name="date"
            type="date"
            required
            defaultValue={defaultDate}
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="revenue">
            收入
          </label>
          <input
            id="revenue"
            name="revenue"
            type="number"
            step="0.01"
            min="0"
            defaultValue="0"
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="cost">
            成本
          </label>
          <input
            id="cost"
            name="cost"
            type="number"
            step="0.01"
            min="0"
            defaultValue="0"
            className="input"
          />
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "正在保存..." : "保存日期"}
        </button>
      </form>

      {finance.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-gray-500">
                <th className="py-2 font-medium">日期</th>
                <th className="py-2 font-medium">收入</th>
                <th className="py-2 font-medium">成本</th>
                <th className="py-2 font-medium">利润</th>
                <th className="py-2 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {finance.map((f) => {
                const del = deleteMonthlyFinance.bind(null, customerId, f.id);
                return (
                  <tr key={f.date} className="border-b border-gray-100">
                    <td className="py-2">{formatDate(f.date)}</td>
                    <td className="py-2 text-brand">
                      {formatCurrency(f.revenue)}
                    </td>
                    <td className="py-2 text-amber-600">
                      {formatCurrency(f.cost)}
                    </td>
                    <td
                      className={`py-2 ${
                        f.profit >= 0 ? "text-emerald-600" : "text-red-600"
                      }`}
                    >
                      {formatCurrency(f.profit)}
                    </td>
                    <td className="py-2 text-right">
                      <ConfirmButton
                        action={del}
                        confirmText={`确定删除 ${formatDate(f.date)} 的记录吗？`}
                        className="text-xs text-red-500 hover:underline"
                      >
                        删除
                      </ConfirmButton>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-gray-400">还没有收支记录。</p>
      )}
    </div>
  );
}
