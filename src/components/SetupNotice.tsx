/**
 * 当数据库尚未配置或未建表时展示的引导信息。
 */
export default function SetupNotice({ error }: { error?: string }) {
  return (
    <div className="card p-8">
      <h1 className="text-xl font-bold">需要先初始化数据库</h1>
      <p className="mt-2 text-sm text-gray-600">
        看起来数据库还未连接或数据表尚未创建。请按以下步骤完成配置：
      </p>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-gray-700">
        <li>
          在 Vercel 控制台进入项目的 <b>Storage</b> 标签，创建一个
          <b> Postgres</b> 数据库并连接到本项目（环境变量会自动注入）。
        </li>
        <li>
          本地开发时运行 <code className="rounded bg-gray-100 px-1">vercel env pull .env.development.local</code> 拉取连接信息。
        </li>
        <li>
          访问 <code className="rounded bg-gray-100 px-1">/api/init</code>{" "}
          完成建表并写入示例数据。
        </li>
      </ol>
      {error && (
        <pre className="mt-4 overflow-x-auto rounded-lg bg-red-50 p-3 text-xs text-red-600">
          {error}
        </pre>
      )}
      <a href="/api/init" className="btn-primary mt-6">
        初始化数据库
      </a>
    </div>
  );
}
