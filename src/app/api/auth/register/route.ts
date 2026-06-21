import { NextRequest, NextResponse } from "next/server";
import { getInviteGuard } from "@/lib/auth/invite-guard-client";
import { inviteReasonMessage, isAuthEnabled, normalizeReasonCode } from "@/lib/auth/config";

export const runtime = "nodejs";

const FALLBACK_AUTH_ERROR = inviteReasonMessage(null);
const CLIENT_ERROR_CODES = new Set([
  "email_exists",
  "user_exists",
  "weak_password",
  "registration_closed",
  "invalid_credentials",
  "http_400",
  "http_409",
]);

function registrationErrorMessage(
  reason: string | null | undefined,
  platformMessage?: string | null
): string {
  const mapped = inviteReasonMessage(reason?.trim());
  if (mapped !== FALLBACK_AUTH_ERROR) return mapped;
  return platformMessage || "注册失败";
}

function registrationErrorStatus(reason: string | null | undefined): number {
  const normalized = reason?.trim().toLowerCase() ?? "";
  if (normalized.includes("timeout") || normalized === "aborterror") return 504;
  if (normalized.includes("fetch failed") || normalized.includes("network")) return 502;
  if (CLIENT_ERROR_CODES.has(normalized)) return 400;
  return 502;
}

// 项目策略为 invite_required 时，注册需带邀请码。把下面的 code 透传给平台即可；
// 若你的注册表单收集邀请码，从 body 解析后一并传入 registerUser。
function parseRegisterBody(
  body: unknown
): { email: string; password: string; code?: string } | null {
  if (!body || typeof body !== "object") return null;
  const { email, password, code } = body as Record<string, unknown>;
  if (typeof email !== "string" || !email.includes("@")) return null;
  if (typeof password !== "string" || password.length < 8) return null;
  return {
    email: email.trim(),
    password,
    code: typeof code === "string" && code.trim() ? code.trim() : undefined,
  };
}

export async function POST(request: NextRequest) {
  if (!isAuthEnabled()) {
    return NextResponse.json({ error: "鉴权未启用" }, { status: 503 });
  }

  try {
    const parsed = parseRegisterBody(await request.json());
    if (!parsed) {
      return NextResponse.json(
        { error: "邮箱或密码无效", code: "invalid_details" },
        { status: 400 }
      );
    }

    const result = await getInviteGuard().registerUser({
      email: parsed.email,
      password: parsed.password,
      code: parsed.code,
    });

    if (result.error || !result.user) {
      const reason = result.error?.code ?? "registration_failed";
      return NextResponse.json(
        {
          error: registrationErrorMessage(reason, result.error?.message),
          code: normalizeReasonCode(reason),
        },
        { status: registrationErrorStatus(reason) }
      );
    }

    return NextResponse.json({
      ok: true,
      user: { id: result.user.id, email: result.user.email },
      redirectTo: "/auth/login",
    });
  } catch (err) {
    console.error("[auth/register]", err);
    const reason = err instanceof Error ? err.message : "registration_failed";
    return NextResponse.json(
      { error: registrationErrorMessage(reason), code: normalizeReasonCode(reason) },
      { status: registrationErrorStatus(reason) }
    );
  }
}
