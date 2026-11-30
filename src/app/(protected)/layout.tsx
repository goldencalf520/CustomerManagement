import Link from "next/link";
import { LogoutButton } from "@/components/auth/LogoutButton";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <div className="border-b border-amber-200 bg-amber-50">
        <div className="mx-auto flex max-w-6xl items-start gap-2 px-4 py-2 text-xs leading-5 text-amber-800">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
          <span>
            演示环境：示例数据保存在数据库中，服务重启不会重置；可在「数据管理」中导入或导出。
          </span>
        </div>
      </div>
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
            <Link href="/relationships" className="text-gray-600 hover:text-brand">
              关系链图
            </Link>
            <Link href="/analytics" className="text-gray-600 hover:text-brand">
              数据分析
            </Link>
            <Link href="/data" className="text-gray-600 hover:text-brand">
              数据管理
            </Link>
            <Link href="/customers/new" className="btn-primary">
              + 新建客户
            </Link>
            <LogoutButton />
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
