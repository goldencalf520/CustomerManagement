import { INVITE_GW_URL, INVITE_API_KEY, INVITE_API_SECRET } from "./invite-credentials";

// ⚠️ 把 cm 改成你的项目短前缀（如 ai / pi / myapp），避免与同机其它子项目的
// cookie 冲突。两个 cookie 必须同名出现在 middleware 与各 API 路由里。
export const SESSION_COOKIE = "cm_session";
export const INVITE_BOUND_COOKIE = "cm_invite_bound";

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 天
  };
}

export function inviteBoundCookieOptions() {
  return sessionCookieOptions();
}

/**
 * 是否启用鉴权门禁。
 *   AUTH_ENABLED=0/false → 强制关闭（本地裸跑无需平台时方便）
 *   AUTH_ENABLED=1/true  → 启用（要求平台凭据齐全）
 *   未设置               → 仅当邀请码平台凭据齐全时自动启用
 */
export function isAuthEnabled(): boolean {
  if (process.env.AUTH_ENABLED === "0" || process.env.AUTH_ENABLED === "false") {
    return false;
  }
  if (process.env.AUTH_ENABLED === "1" || process.env.AUTH_ENABLED === "true") {
    return hasAuthConfig();
  }
  return hasAuthConfig();
}

function hasAuthConfig(): boolean {
  return Boolean(INVITE_GW_URL && INVITE_API_KEY && INVITE_API_SECRET);
}

/** 发往平台的 externalUser 哈希盐（见 user-hash.ts）。生产环境务必改掉。 */
export function getAuthUserSalt(): string {
  return process.env.AUTH_USER_SALT ?? "cm-auth-salt";
}

/**
 * 跨服务端路由与客户端共享的稳定错误码。路由把它作为 `code` 返回，
 * 客户端据此映射本地化文案，未知时回退服务端 `error` 文本。
 */
export type AuthErrorCode =
  | "network"
  | "timeout"
  | "invite_invalid"
  | "invite_expired"
  | "invite_not_started"
  | "invite_disabled"
  | "seat_exhausted"
  | "project_disabled"
  | "platform_unavailable"
  | "invalid_details"
  | "email_exists"
  | "invalid_credentials"
  | "user_disabled"
  | "invite_required"
  | "weak_password"
  | "registration_closed"
  | "unknown";

/** 把上游 reason / 抛错信息归一化为稳定错误码。 */
export function normalizeReasonCode(reason: string | null | undefined): AuthErrorCode {
  const normalized = reason?.toLowerCase().trim();
  if (!normalized) return "unknown";
  if (normalized.includes("timeout") || normalized === "aborterror") return "timeout";
  if (
    normalized.includes("fetch failed") ||
    normalized.includes("network") ||
    normalized === "econnreset" ||
    normalized === "enotfound"
  ) {
    return "network";
  }

  switch (normalized) {
    case "not_found":
    case "invite_invalid":
      return "invite_invalid";
    case "expired":
      return "invite_expired";
    case "not_started":
      return "invite_not_started";
    case "disabled":
      return "invite_disabled";
    case "seat_exhausted":
    case "code_seat_exhausted":
      return "seat_exhausted";
    case "project_disabled":
      return "project_disabled";
    case "platform_unavailable":
      return "platform_unavailable";
    case "http_400":
      return "invalid_details";
    case "http_409":
    case "user_exists":
    case "email_exists":
      return "email_exists";
    case "invalid_credentials":
      return "invalid_credentials";
    case "user_disabled":
      return "user_disabled";
    case "invite_required":
      return "invite_required";
    case "weak_password":
      return "weak_password";
    case "registration_closed":
      return "registration_closed";
    default:
      return "unknown";
  }
}

/** 把 reason 映射为中文文案（服务端兜底用；前端可改为按 code 查 i18n）。 */
export function inviteReasonMessage(reason: string | null | undefined): string {
  const normalized = reason?.toLowerCase();
  if (normalized?.includes("timeout") || normalized === "aborterror") {
    return "请求超时，请检查网络后重试";
  }
  if (
    normalized?.includes("fetch failed") ||
    normalized?.includes("network") ||
    normalized === "econnreset" ||
    normalized === "enotfound"
  ) {
    return "网络连接失败，请检查网络后重试";
  }

  switch (normalized) {
    case "not_found":
    case "invite_invalid":
      return "邀请码不存在或无效";
    case "expired":
      return "邀请码已过期";
    case "not_started":
      return "邀请码尚未生效";
    case "disabled":
      return "邀请码已被禁用";
    case "seat_exhausted":
    case "code_seat_exhausted":
      return "邀请码名额已用尽";
    case "project_disabled":
      return "服务暂不可用，请联系管理员";
    case "platform_unavailable":
      return "授权服务暂不可用";
    case "http_400":
      return "注册信息无效";
    case "http_409":
    case "user_exists":
    case "email_exists":
      return "该邮箱已注册";
    case "invalid_credentials":
      return "邮箱或密码错误";
    case "user_disabled":
      return "账号已被禁用";
    case "invite_required":
      return "需要邀请码";
    case "weak_password":
      return "密码至少 8 位";
    case "registration_closed":
      return "注册已关闭";
    default:
      return "鉴权失败";
  }
}
