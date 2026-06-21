import { NextRequest, NextResponse } from "next/server";
import { getInviteGuard } from "@/lib/auth/invite-guard-client";
import {
  INVITE_BOUND_COOKIE,
  inviteBoundCookieOptions,
  inviteReasonMessage,
  isAuthEnabled,
  normalizeReasonCode,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/lib/auth/config";

export const runtime = "nodejs";

function parseLoginBody(body: unknown): { email: string; password: string } | null {
  if (!body || typeof body !== "object") return null;
  const { email, password } = body as Record<string, unknown>;
  if (typeof email !== "string" || !email.includes("@")) return null;
  if (typeof password !== "string" || password.length === 0) return null;
  return { email: email.trim(), password };
}

export async function POST(request: NextRequest) {
  if (!isAuthEnabled()) {
    return NextResponse.json({ error: "鉴权未启用" }, { status: 503 });
  }

  try {
    const parsed = parseLoginBody(await request.json());
    if (!parsed) {
      return NextResponse.json(
        { error: "邮箱或密码无效", code: "invalid_details" },
        { status: 400 }
      );
    }

    const result = await getInviteGuard().loginUser(parsed.email, parsed.password);
    if (!result.valid || !result.token || !result.user) {
      const code = result.reason ? normalizeReasonCode(result.reason) : "invalid_credentials";
      return NextResponse.json(
        { error: inviteReasonMessage(result.reason) || "邮箱或密码错误", code },
        { status: 401 }
      );
    }

    // 平台信号优先：凭据正确但绑定码失效时 needsInvite=true。
    const needsInvite = result.needsInvite ?? !result.user.code;
    const res = NextResponse.json({
      ok: true,
      user: { id: result.user.id, email: result.user.email },
      invite: needsInvite ? null : result.user.code ?? null,
      needsInvite,
    });
    res.cookies.set(SESSION_COOKIE, result.token, sessionCookieOptions());
    if (needsInvite) {
      res.cookies.set(INVITE_BOUND_COOKIE, "", { ...inviteBoundCookieOptions(), maxAge: 0 });
    } else {
      res.cookies.set(INVITE_BOUND_COOKIE, "1", inviteBoundCookieOptions());
    }
    return res;
  } catch (err) {
    console.error("[auth/login]", err);
    const code = normalizeReasonCode(err instanceof Error ? err.message : null);
    return NextResponse.json(
      { error: inviteReasonMessage(err instanceof Error ? err.message : null), code },
      { status: code === "timeout" ? 504 : code === "network" ? 502 : 500 }
    );
  }
}
