import { NextResponse } from "next/server";
import { createTables, seedSampleData } from "@/db/init";

export const dynamic = "force-dynamic";

/**
 * 初始化数据库：建表 + 写入示例数据。
 * 可选地通过 INIT_SECRET 保护：访问 /api/init?secret=xxx。
 */
async function handle(request: Request) {
  const secret = process.env.INIT_SECRET;
  if (secret) {
    const url = new URL(request.url);
    if (url.searchParams.get("secret") !== secret) {
      return NextResponse.json({ error: "未授权" }, { status: 401 });
    }
  }

  try {
    await createTables();
    const seed = await seedSampleData();
    return NextResponse.json({ ok: true, ...seed });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
        hint: "请确认已在 Vercel 上连接 Postgres 数据库，且环境变量已注入。",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  const res = await handle(request);
  // GET 初始化成功后跳转回客户列表，便于浏览器直接访问。
  if (res.status === 200) {
    return NextResponse.redirect(new URL("/customers", request.url));
  }
  return res;
}

export async function POST(request: Request) {
  return handle(request);
}
