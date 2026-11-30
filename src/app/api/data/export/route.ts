import { NextResponse } from "next/server";
import { exportAllData } from "@/lib/transfer";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * 导出全部客户与月度收支为 JSON 文件。
 * 文件名带日期，浏览器会直接下载。
 */
export async function GET() {
  try {
    const payload = await exportAllData();
    const filename = `customer-management-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[api/data/export]", err);
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "导出失败",
      },
      { status: 500 }
    );
  }
}
