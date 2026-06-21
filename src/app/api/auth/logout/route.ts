import { NextResponse } from "next/server";
import {
  INVITE_BOUND_COOKIE,
  SESSION_COOKIE,
  isAuthEnabled,
  sessionCookieOptions,
} from "@/lib/auth/config";

export const runtime = "nodejs";

export async function POST() {
  if (!isAuthEnabled()) {
    return NextResponse.json({ ok: true, disabled: true });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
  res.cookies.set(INVITE_BOUND_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
  return res;
}
