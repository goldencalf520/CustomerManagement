import Link from "next/link";
import type { CustomerDetail } from "@/lib/data";

type Props = {
  action: (formData: FormData) => void;
  customer?: CustomerDetail;
  submitLabel?: string;
};

/**
 * 客户信息表单，复用于新建与编辑。
 * 包含基本信息、用户画像（实际需求）以及产品成果链接。
 */
export default function CustomerForm({
  action,
  customer,
  submitLabel = "保存",
}: Props) {
  return (
    <form action={action} className="space-y-6">
      <section className="card p-6">
        <h2 className="mb-4 text-base font-semibold">基本信息</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="name">
              客户姓名 *
            </label>
            <input
              id="name"
              name="name"
              required
              defaultValue={customer?.name ?? ""}
              className="input"
              placeholder="张三"
            />
          </div>
          <div>
            <label className="label" htmlFor="company">
              公司
            </label>
            <input
              id="company"
              name="company"
              defaultValue={customer?.company ?? ""}
              className="input"
              placeholder="某某科技有限公司"
            />
          </div>
          <div>
            <label className="label" htmlFor="email">
              邮箱
            </label>
            <input
              id="email"
              name="email"
              type="email"
              defaultValue={customer?.email ?? ""}
              className="input"
              placeholder="name@example.com"
            />
          </div>
          <div>
            <label className="label" htmlFor="phone">
              电话
            </label>
            <input
              id="phone"
              name="phone"
              defaultValue={customer?.phone ?? ""}
              className="input"
              placeholder="138-0000-0000"
            />
          </div>
          <div>
            <label className="label" htmlFor="status">
              客户状态
            </label>
            <select
              id="status"
              name="status"
              defaultValue={customer?.status ?? "lead"}
              className="input"
            >
              <option value="lead">潜在客户</option>
              <option value="active">合作中</option>
              <option value="inactive">已流失</option>
            </select>
          </div>
        </div>
      </section>

      <section className="card p-6">
        <h2 className="mb-4 text-base font-semibold">用户画像 & 产品成果</h2>
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="actualNeeds">
              实际需求
            </label>
            <textarea
              id="actualNeeds"
              name="actualNeeds"
              rows={3}
              defaultValue={customer?.actualNeeds ?? ""}
              className="input"
              placeholder="描述客户的真实需求与目标……"
            />
          </div>
          <div>
            <label className="label" htmlFor="productUrl">
              产品成果链接（网站 / URL）
            </label>
            <input
              id="productUrl"
              name="productUrl"
              type="url"
              defaultValue={customer?.productUrl ?? ""}
              className="input"
              placeholder="https://your-product.vercel.app"
            />
          </div>
          <div>
            <label className="label" htmlFor="notes">
              备注
            </label>
            <textarea
              id="notes"
              name="notes"
              rows={2}
              defaultValue={customer?.notes ?? ""}
              className="input"
              placeholder="其他补充信息……"
            />
          </div>
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button type="submit" className="btn-primary">
          {submitLabel}
        </button>
        <Link
          href={customer ? `/customers/${customer.id}` : "/customers"}
          className="btn-secondary"
        >
          取消
        </Link>
      </div>
    </form>
  );
}
