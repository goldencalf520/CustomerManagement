import { NextResponse, type NextRequest } from "next/server";
import { INVITE_BOUND_COOKIE, isAuthEnabled, SESSION_COOKIE } from "@/lib/auth/config";

// 公开路径：鉴权相关页面/接口本身必须可达，否则会死循环重定向。
// 如有健康检查、webhook 等无 cookie 的入口，也加到这里。
// /api/init 是数据库 seeding 接口，自带 INIT_SECRET 保护，需在登录前可达。
const PUBLIC_PATH_PREFIXES = ["/auth/", "/api/auth/", "/api/health", "/api/init"];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export async function middleware(request: NextRequest) {
  if (!isAuthEnabled()) return NextResponse.next();

  const { pathname } = request.nextUrl;
  if (isPublicPath(pathname)) return NextResponse.next();

  // middleware 只看 cookie 是否存在（Edge 上轻量）；时效校验交给
  // /api/auth/session 与各 API 路由（Node runtime，能跑 crypto/SDK）。
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    const inviteBound = request.cookies.get(INVITE_BOUND_COOKIE)?.value === "1";
    if (inviteBound) return NextResponse.next();

    // 已登录但未绑定有效邀请码 → 引导去绑定。
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "invite_required" }, { status: 403 });
    }
    const inviteUrl = request.nextUrl.clone();
    inviteUrl.pathname = "/auth/invite";
    inviteUrl.searchParams.set("next", pathname + request.nextUrl.search);
    return NextResponse.redirect(inviteUrl);
  }

  // 未登录。
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/auth/login";
  loginUrl.searchParams.set("next", pathname + request.nextUrl.search);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
