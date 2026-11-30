import Link from "next/link";
import { LogoutButton } from "@/components/auth/LogoutButton";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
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
            <Link href="/relationships" className="text-gray-600 hover:text-brand">
              关系链图
            </Link>
            <Link href="/sources" className="text-gray-600 hover:text-brand">
              来源分析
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
