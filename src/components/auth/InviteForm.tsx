"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthCard } from "./AuthCard";

interface InviteFormProps {
  /** 绑定成功后进入的主应用路径。 */
  appHome?: string;
}

// 邀请码绑定/换绑页。进入时先查会话：未登录踢回登录页；已绑有效码直接进主应用。
export function InviteForm({ appHome = "/" }: InviteFormProps) {
  const router = useRouter();
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    async function refreshSession() {
      const res = await fetch("/api/auth/session");
      const data = await res.json().catch(() => ({}));
      if (!alive) return;
      if (res.status === 401) {
        router.replace("/auth/login");
        return;
      }
      if (res.ok && data.authenticated && !data.needsInvite) {
        router.replace(appHome);
        router.refresh();
      }
    }
    refreshSession().catch(() => {});
    return () => {
      alive = false;
    };
  }, [router, appHome]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!inviteCode.trim()) {
      setError("请输入邀请码");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/bind-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode: inviteCode.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "邀请码无效");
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
    <AuthCard title="绑定邀请码" subtitle="输入有效邀请码以进入应用">
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <div className="space-y-1.5">
          <label htmlFor="inviteCode" className="text-xs font-medium text-neutral-500">
            邀请码
          </label>
          <input
            id="inviteCode"
            type="text"
            autoComplete="off"
            placeholder="XXXX-XXXX-XXXX"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            required
            autoFocus
            className="w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/15 dark:focus:border-white/40"
          />
        </div>

        {error && (
          <p className="rounded-md border border-red-500/30 bg-red-500/5 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-black px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
        >
          {loading ? "校验中…" : "绑定并进入"}
        </button>
      </form>
    </AuthCard>
  );
}
