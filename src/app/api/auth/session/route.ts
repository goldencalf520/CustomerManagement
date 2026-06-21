import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getInviteGuard } from "@/lib/auth/invite-guard-client";
import {
  INVITE_BOUND_COOKIE,
  inviteBoundCookieOptions,
  inviteReasonMessage,
  isAuthEnabled,
  SESSION_COOKIE,
} from "@/lib/auth/config";

export const runtime = "nodejs";

/**
 * 当前会话状态。客户端登录后/进入受保护页前调用。
 * 绑定码失效（过期/禁用/名额耗尽）与「无绑定码」同等处理：保留会话，
 * 但置 needsInvite=true，引导用户换绑一个有效邀请码而不是直接登出。
 */
export async function GET() {
  if (!isAuthEnabled()) {
    return NextResponse.json({ authenticated: true, disabled: true });
  }

  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  try {
    const guard = getInviteGuard();
    const { user } = await guard.getCurrentUser(token);

    let needsInvite = !user.code;
    if (user.code) {
      const verifyResult = await guard.verify({ code: user.code, externalUser: user.id });
      // 平台短暂不可达时视作「仍然绑定」，避免把健康用户误踢到换绑页。
      if (!verifyResult.valid && verifyResult.reason !== "platform_unavailable") {
        needsInvite = true;
      }
    }

    const res = NextResponse.json({
      authenticated: true,
      user: { id: user.id, email: user.email },
      invite: needsInvite ? null : user.code ?? null,
      needsInvite,
    });
    if (needsInvite) {
      res.cookies.set(INVITE_BOUND_COOKIE, "", { ...inviteBoundCookieOptions(), maxAge: 0 });
    } else {
      res.cookies.set(INVITE_BOUND_COOKIE, "1", inviteBoundCookieOptions());
    }
    return res;
  } catch (err) {
    return NextResponse.json(
      {
        authenticated: false,
        error: inviteReasonMessage(err instanceof Error ? err.message.toLowerCase() : null),
      },
      { status: 401 }
    );
  }
}
