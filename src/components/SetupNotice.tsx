/**
 * 当数据库尚未配置或连接失败时展示的引导信息。
 * 正常情况下部署构建会自动建表并写入演示数据，这里只作为兜底提示。
 */
export default function SetupNotice({ error }: { error?: string }) {
  return (
    <div className="card p-8">
      <h1 className="text-xl font-bold">数据库尚未连接</h1>
      <p className="mt-2 text-sm text-gray-600">
        页面读取数据失败。项目会在部署构建时自动建表，并在客户表为空时写入演示数据，
        正常情况下不需要手动初始化。
      </p>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-gray-700">
        <li>
          在 Vercel 项目中连接 Neon 数据库，确认已注入
          <code className="mx-1 rounded bg-gray-100 px-1">DATABASE_URL</code>
          环境变量。
        </li>
        <li>重新部署一次，构建阶段会自动建表并写入演示数据。</li>
        <li>
          本地开发时运行
          <code className="mx-1 rounded bg-gray-100 px-1">
            vercel env pull .env.local
          </code>
          拉取连接信息。
        </li>
      </ol>
      {error && (
        <pre className="mt-4 overflow-x-auto rounded-lg bg-red-50 p-3 text-xs text-red-600">
          {error}
        </pre>
      )}
      <a href="/api/init" className="btn-secondary mt-6">
        手动初始化数据库（可选）
      </a>
    </div>
  );
}
