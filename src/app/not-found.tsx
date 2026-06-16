import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card p-10 text-center">
      <h1 className="text-2xl font-bold">未找到页面</h1>
      <p className="mt-2 text-sm text-gray-500">该客户或页面不存在。</p>
      <Link href="/customers" className="btn-primary mt-6">
        返回客户列表
      </Link>
    </div>
  );
}
