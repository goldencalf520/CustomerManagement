import { permanentRedirect } from "next/navigation";

/**
 * 旧「来源分析」路由，已并入「数据分析」页面的来源分析子 Tab。
 */
export default function SourcesPage() {
  permanentRedirect("/analytics");
}
