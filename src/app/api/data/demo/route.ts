import { NextResponse } from "next/server";
import { createTables, seedSampleData } from "@/db/init";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * 载入初始演示数据。
 * 仅在 customers 表为空时写入；已有数据时返回 skipped，不会覆盖。
 */
export async function POST() {
  try {
    // 幂等建表，兼容尚未执行过 /api/init 的新数据库。
    await createTables();
    const result = await seedSampleData();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[api/data/demo]", err);
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "载入演示数据失败",
      },
      { status: 500 }
    );
  }
}
