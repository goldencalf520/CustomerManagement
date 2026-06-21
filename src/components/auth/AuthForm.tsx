"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthCard } from "./AuthCard";

type AuthMode = "login" | "register";

interface AuthFormProps {
  mode: AuthMode;
  /** 登录/绑定成功后进入的主应用路径。 */
  appHome?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 登录 / 注册二合一表单。提交到 /api/auth/login | /api/auth/register。
// 错误展示优先用服务端返回的 error 文本（已本地化），无则回退通用文案。
export function AuthForm({ mode, appHome = "/" }: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";

  function validate(): string | null {
    const trimmed = email.trim();
    if (!trimmed) return "请输入邮箱";
    if (!EMAIL_RE.test(trimmed)) return "邮箱格式不正确";
    if (!password) return "请输入密码";
    if (mode === "register" && password.length < 8) return "密码至少 8 位";
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "操作失败，请重试");
        return;
      }

      if (mode === "register") {
        setNotice("注册成功，正在跳转登录…");
        setTimeout(() => {
          router.replace("/auth/login");
          router.refresh();
        }, 1200);
        return;
      }

      if (data.needsInvite) {
        router.replace("/auth/invite");
        router.refresh();
        return;
      }

      router.replace(appHome);
      router.refresh();
    } catch {
      setError("网络连接失败，请检查网络后重试");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard
      title={mode === "login" ? "登录" : "注册"}
      subtitle={mode === "login" ? "使用邮箱与密码登录" : "创建一个新账号"}
      footer={
        <>
          {mode === "login" ? "还没有账号？" : "已有账号？"}{" "}
          <Link
            href={mode === "login" ? "/auth/register" : "/auth/login"}
            className="font-medium underline-offset-4 hover:underline"
          >
            {mode === "login" ? "去注册" : "去登录"}
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <div className="space-y-1.5">
          <label htmlFor="email" className="text-xs font-medium text-neutral-500">
            邮箱
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
            className="w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/15 dark:focus:border-white/40"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="text-xs font-medium text-neutral-500">
            密码
          </label>
          <input
            id="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
            className="w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/15 dark:focus:border-white/40"
          />
        </div>

        {error && (
          <p className="rounded-md border border-red-500/30 bg-red-500/5 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}
        {notice && (
          <p className="rounded-md border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 text-sm text-emerald-600">
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || notice !== null}
          className="w-full rounded-md bg-black px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
        >
          {loading ? "处理中…" : mode === "login" ? "登录" : "注册"}
        </button>
      </form>
    </AuthCard>
  );
}
