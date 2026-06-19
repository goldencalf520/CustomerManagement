import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "客户管理平台",
  description: "客户列表、客户详情、用户画像与月度收支管理",
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='20' fill='%234f46e5'/><text x='50%' y='55%' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='60' font-weight='bold' fill='white'>C</text></svg>",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>
        <div className="min-h-screen">
          <header className="border-b border-gray-200 bg-white">
            <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
              <Link href="/customers" className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white">
                  C
                </span>
                <span className="text-lg font-semibold">客户管理平台</span>
              </Link>
              <nav className="flex items-center gap-4 text-sm">
                <Link href="/customers" className="text-gray-600 hover:text-brand">
                  客户列表
                </Link>
                <Link
                  href="/relationships"
                  className="text-gray-600 hover:text-brand"
                >
                  关系链图
                </Link>
                <Link href="/sources" className="text-gray-600 hover:text-brand">
                  来源分析
                </Link>
                <Link href="/customers/new" className="btn-primary">
                  + 新建客户
                </Link>
              </nav>
            </div>
          </header>
          <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
