import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getInviteGuard } from "@/lib/auth/invite-guard-client";
import {
  INVITE_BOUND_COOKIE,
  inviteBoundCookieOptions,
  isAuthEnabled,
  SESSION_COOKIE,
} from "@/lib/auth/config";

export const runtime = "nodejs";

// 周期性复校当前用户邀请码的时效（顶部到期横幅 / 轮询此接口）。
// 返回 { bound, valid, validUntil, remainingSeats } 供前端展示与决策。
export async function GET() {
  if (!isAuthEnabled()) {
    return NextResponse.json(
      { bound: true, valid: true, validUntil: null },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) {
    return NextResponse.json(
      { bound: false, valid: false },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const guard = getInviteGuard();
    const { user } = await guard.getCurrentUser(token);

    if (!user.code) {
      const res = NextResponse.json(
        { bound: false, valid: false },
        { headers: { "Cache-Control": "no-store" } }
      );
      res.cookies.set(INVITE_BOUND_COOKIE, "", { ...inviteBoundCookieOptions(), maxAge: 0 });
      return res;
    }

    const result = await guard.verify({ code: user.code, externalUser: user.id });

    // 平台短暂不可达：维持现状，不踢人。
    if (!result.valid && result.reason === "platform_unavailable") {
      return NextResponse.json(
        { bound: true, valid: true, validUntil: null, unavailable: true },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const validUntil = result.code?.validUntil ?? null;
    const res = NextResponse.json(
      {
        bound: true,
        valid: result.valid,
        reason: result.reason ?? null,
        validUntil,
        remainingSeats: result.code?.remainingSeats ?? null,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
    if (result.valid) {
      res.cookies.set(INVITE_BOUND_COOKIE, "1", inviteBoundCookieOptions());
    } else {
      res.cookies.set(INVITE_BOUND_COOKIE, "", { ...inviteBoundCookieOptions(), maxAge: 0 });
    }
    return res;
  } catch {
    return NextResponse.json(
      { bound: true, valid: false },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }
}
