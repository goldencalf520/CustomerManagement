import { upsertMonthlyFinance, deleteMonthlyFinance } from "@/lib/actions";
import { formatCurrency, formatMonth } from "@/lib/utils";
import type { MonthlyPoint } from "@/lib/data";
import ConfirmButton from "./ConfirmButton";

type Props = {
  customerId: number;
  finance: MonthlyPoint[];
};

/**
 * 月度收支管理：添加 / 更新某月数据，并以表格列出已有记录。
 */
export default function MonthlyFinancePanel({ customerId, finance }: Props) {
  const upsert = upsertMonthlyFinance.bind(null, customerId);
  const defaultMonth = new Date().toISOString().slice(0, 7);

  return (
    <div className="space-y-4">
      <form
        action={upsert}
        className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]"
      >
        <div>
          <label className="label" htmlFor="month">
            月份
          </label>
          <input
            id="month"
            name="month"
            type="month"
            required
            defaultValue={defaultMonth}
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
        <button type="submit" className="btn-primary">
          保存月份
        </button>
      </form>

      {finance.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-left text-gray-500">
                <th className="py-2 font-medium">月份</th>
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
                  <tr key={f.month} className="border-b border-gray-100">
                    <td className="py-2">{formatMonth(f.month)}</td>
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
                        confirmText={`确定删除 ${formatMonth(f.month)} 的记录吗？`}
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
        <p className="text-sm text-gray-400">还没有月度记录。</p>
      )}
    </div>
  );
}
