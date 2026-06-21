import { NextRequest, NextResponse } from "next/server";
import { getInviteGuard } from "@/lib/auth/invite-guard-client";
import {
  INVITE_BOUND_COOKIE,
  inviteBoundCookieOptions,
  inviteReasonMessage,
  isAuthEnabled,
  normalizeReasonCode,
  SESSION_COOKIE,
} from "@/lib/auth/config";

export const runtime = "nodejs";

function parseBody(body: unknown): { code: string } | null {
  if (!body || typeof body !== "object") return null;
  // 兼容前端字段名 inviteCode / code。
  const raw =
    (body as Record<string, unknown>).code ?? (body as Record<string, unknown>).inviteCode;
  if (typeof raw !== "string" || raw.trim().length === 0) return null;
  return { code: raw.trim() };
}

// 首次绑定 / 换绑邀请码：核销绑定到当前产品用户（消耗名额）。
export async function POST(request: NextRequest) {
  if (!isAuthEnabled()) {
    return NextResponse.json({ error: "鉴权未启用" }, { status: 503 });
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    return NextResponse.json(
      { ok: false, reason: "invalid_credentials", error: "未登录" },
      { status: 401 }
    );
  }

  try {
    const parsed = parseBody(await request.json().catch(() => ({})));
    if (!parsed) {
      return NextResponse.json(
        { ok: false, reason: "empty", error: "请输入邀请码" },
        { status: 400 }
      );
    }

    const result = await getInviteGuard().bindUserCode(token, parsed.code);
    if (result.error || result.ok === false) {
      const code = normalizeReasonCode(result.error?.code);
      return NextResponse.json(
        {
          ok: false,
          reason: result.error?.code ?? code,
          error: inviteReasonMessage(result.error?.code) || result.error?.message || "邀请码无效",
          code,
        },
        { status: code === "timeout" ? 504 : code === "network" ? 502 : 400 }
      );
    }

    const res = NextResponse.json({ ok: true });
    res.cookies.set(INVITE_BOUND_COOKIE, "1", inviteBoundCookieOptions());
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : null;
    const code = normalizeReasonCode(message);
    return NextResponse.json(
      {
        ok: false,
        reason: message ?? code,
        error: inviteReasonMessage(message) || "邀请码校验失败",
        code,
      },
      { status: code === "timeout" ? 504 : code === "network" ? 502 : 400 }
    );
  }
}
