"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// 退出登录：POST /api/auth/logout 清除会话 cookie 后跳回登录页。
export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleLogout() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      /* 忽略：无论成功与否都回登录页 */
    } finally {
      router.replace("/auth/login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={busy}
      className="text-gray-600 hover:text-brand disabled:opacity-50"
    >
      {busy ? "退出中…" : "退出"}
    </button>
  );
}
