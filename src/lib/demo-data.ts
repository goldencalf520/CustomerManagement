/**
 * 初始演示数据。
 *
 * 供 `/api/init` 首次建表时写入，也可作为导入 JSON 的数据参考。
 * 关系链通过 referrerIndex 指向本数组中的下标，写入时再映射为真实客户 ID，
 * 因此新增/调整演示客户顺序时无需手动维护数据库 ID。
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
  status: "lead" | "active" | "inactive";
  actualNeeds: string;
  productUrl: string;
  notes: string;
  sourceChannel: string;
  /** 推荐人 / 上线在本数组中的下标；null 表示自主开发。 */
  referrerIndex: number | null;
  finance: DemoFinance[];
};

/**
 * 生成 2026 年某几个月的收支序列，每月 15 日一条。
 * revenueStep / costStep 用于制造逐月增长的趋势，让图表有可读性。
 */
function monthlySeries(
  startMonth: number,
  endMonth: number,
  revenueBase: number,
  revenueStep: number,
  costBase: number,
  costStep: number
): DemoFinance[] {
  const rows: DemoFinance[] = [];
  for (let month = startMonth; month <= endMonth; month += 1) {
    const offset = month - startMonth;
    rows.push({
      date: `2026-${String(month).padStart(2, "0")}-15`,
      revenue: revenueBase + revenueStep * offset,
      cost: costBase + costStep * offset,
    });
  }
  return rows;
}

export const DEMO_CUSTOMERS: DemoCustomer[] = [
  {
    name: "张伟",
    company: "蓝海科技有限公司",
    email: "zhangwei@bluesea.com",
    phone: "138-0000-1111",
    status: "active",
    actualNeeds: "需要一套企业官网 + 在线预约系统，提升获客转化率。",
    productUrl: "https://bluesea-demo.vercel.app",
    notes: "核心经销商，长期合作，转介绍能力强。",
    sourceChannel: "video",
    referrerIndex: null,
    finance: monthlySeries(1, 10, 20000, 1500, 8000, 400),
  },
  {
    name: "李娜",
    company: "云上电商工作室",
    email: "lina@cloudshop.com",
    phone: "139-2222-3333",
    status: "active",
    actualNeeds: "搭建独立站并接入支付与数据看板，需要长期运维支持。",
    productUrl: "https://cloudshop-demo.vercel.app",
    notes: "由张伟转介绍而来，复购意愿较高。",
    sourceChannel: "referral",
    referrerIndex: 0,
    finance: monthlySeries(2, 10, 15000, 1800, 6000, 450),
  },
  {
    name: "王强",
    company: "初创团队 Demo",
    email: "wangqiang@startup.io",
    phone: "137-4444-5555",
    status: "lead",
    actualNeeds: "处于需求沟通阶段，计划开发一款 SaaS 工具的落地页。",
    productUrl: "",
    notes: "预算有限，先做小范围验证。",
    sourceChannel: "referral",
    referrerIndex: 1,
    finance: [],
  },
  {
    name: "赵敏",
    company: "敏行设计",
    email: "zhaomin@minxing.com",
    phone: "136-6666-7777",
    status: "active",
    actualNeeds: "面谈后确定为线下门店搭建品牌官网与预约小程序。",
    productUrl: "https://minxing-demo.vercel.app",
    notes: "面对面沟通建立信任，设计行业转介绍潜力大。",
    sourceChannel: "in_person",
    referrerIndex: null,
    finance: monthlySeries(3, 10, 12000, 1300, 5000, 380),
  },
  {
    name: "陈晨",
    company: "星野文化传媒",
    email: "chenchen@xingye.com",
    phone: "135-8888-9999",
    status: "active",
    actualNeeds: "需要内容矩阵官网与活动报名系统，配合短视频投放。",
    productUrl: "https://xingye-demo.vercel.app",
    notes: "从社交媒体咨询进入，决策速度快。",
    sourceChannel: "social_media",
    referrerIndex: null,
    finance: monthlySeries(4, 10, 18000, 1100, 7000, 300),
  },
  {
    name: "刘洋",
    company: "远航物流",
    email: "liuyang@yuanhang.com",
    phone: "134-1234-5678",
    status: "lead",
    actualNeeds: "希望做一套运单可视化系统，目前仍在评估阶段。",
    productUrl: "",
    notes: "线下活动认识，需求较复杂，需要再跟进。",
    sourceChannel: "event",
    referrerIndex: null,
    finance: [],
  },
  {
    name: "周琳",
    company: "拾光咖啡",
    email: "zhoulin@shiguang.com",
    phone: "133-2468-1357",
    status: "active",
    actualNeeds: "小程序点单 + 会员积分体系，兼顾线上外卖入口。",
    productUrl: "https://shiguang-demo.vercel.app",
    notes: "赵敏转介绍，门店已有三家。",
    sourceChannel: "referral",
    referrerIndex: 3,
    finance: monthlySeries(5, 10, 8000, 1200, 3000, 400),
  },
  {
    name: "孙浩",
    company: "智造工坊",
    email: "sunhao@zhizao.com",
    phone: "132-3698-2580",
    status: "inactive",
    actualNeeds: "设备展示官网与询价表单，曾投放广告获客。",
    productUrl: "",
    notes: "广告投放成本偏高，合作 5 个月后暂停，可尝试重新激活。",
    sourceChannel: "ad",
    referrerIndex: null,
    finance: [
      { date: "2026-01-15", revenue: 14000, cost: 8000 },
      { date: "2026-02-15", revenue: 13500, cost: 7800 },
      { date: "2026-03-15", revenue: 12000, cost: 7200 },
      { date: "2026-04-15", revenue: 9000, cost: 6000 },
      { date: "2026-05-15", revenue: 6000, cost: 4500 },
    ],
  },
  {
    name: "吴静",
    company: "青山教育",
    email: "wujing@qingshan.com",
    phone: "131-1470-2580",
    status: "active",
    actualNeeds: "课程报名与学员管理系统，需要对接微信支付。",
    productUrl: "https://qingshan-demo.vercel.app",
    notes: "张伟转介绍，秋季招生前完成上线。",
    sourceChannel: "referral",
    referrerIndex: 0,
    finance: monthlySeries(6, 10, 16000, 1600, 6000, 400),
  },
  {
    name: "郑凯",
    company: "蓝鲸健身",
    email: "zhengkai@lanjing.com",
    phone: "130-2580-3690",
    status: "lead",
    actualNeeds: "会员管理与私教预约小程序，正在对比多家方案。",
    productUrl: "",
    notes: "通过搜索引擎找到我们，尚未报价。",
    sourceChannel: "search",
    referrerIndex: null,
    finance: [],
  },
];
