import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "客户管理平台",
  description: "客户列表、客户详情、用户画像与月度收支管理",
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='20' fill='%234f46e5'/><text x='50%' y='55%' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='60' font-weight='bold' fill='white'>C</text></svg>",
  },
};

// 根布局只保留 html/body 与全局样式。应用头部/导航移到 (protected)/layout.tsx，
// 这样 /auth/* 认证页不会带上业务导航。
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
