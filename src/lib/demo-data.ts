import demoCustomers from "./demo-data.json";

/**
 * 初始演示数据。
 *
 * 数据源为 `demo-data.json`，这样前端、`/api/init` 与部署构建时的
 * `scripts/migrate.mjs` 可以共用同一份数据，不需要维护两份演示数据。
 *
 * 关系链通过 referrerIndex 指向本数组中的下标，写入时再映射为真实客户 ID。
 */
export type DemoFinance = {
  date: string;
  revenue: number;
  cost: number;
};

export type DemoCustomer = {
  name: string;
  company: string;
  email: string;
  phone: string;
  status: string;
  actualNeeds: string;
  productUrl: string;
  notes: string;
  sourceChannel: string;
  /** 推荐人 / 上线在本数组中的下标；null 表示自主开发。 */
  referrerIndex: number | null;
  finance: DemoFinance[];
};

export const DEMO_CUSTOMERS = demoCustomers as DemoCustomer[];
