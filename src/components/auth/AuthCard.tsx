"use client";

import type { ReactNode } from "react";

interface AuthCardProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

// 极简卡片容器。用 Tailwind 类，无第三方 UI 依赖；可按项目设计体系替换。
export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <div className="flex min-h-screen w-full items-center justify-center p-5">
      <div className="flex w-full max-w-sm flex-col items-center">
        <div className="w-full rounded-2xl border border-black/10 bg-white p-7 shadow-xl dark:border-white/10 dark:bg-neutral-900">
          <div className="mb-6 space-y-1.5 text-center">
            <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
            {subtitle && <p className="text-sm text-neutral-500">{subtitle}</p>}
          </div>
          {children}
        </div>
        {footer && <div className="mt-6 text-center text-sm text-neutral-500">{footer}</div>}
      </div>
    </div>
  );
}
