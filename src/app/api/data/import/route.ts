import { NextRequest, NextResponse } from "next/server";
import { ImportError, importAllData } from "@/lib/transfer";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * 导入 JSON：追加客户与月度收支，不会删除已有数据。
 * 支持本系统导出的 { version, customers } 结构，也支持直接的客户数组。
 */
export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "请求体不是合法的 JSON" },
      { status: 400 }
    );
  }

  try {
    const result = await importAllData(payload);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof ImportError) {
      return NextResponse.json(
        { ok: false, error: err.message },
        { status: 400 }
      );
    }

    console.error("[api/data/import]", err);
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "导入失败",
      },
      { status: 500 }
    );
  }
}
