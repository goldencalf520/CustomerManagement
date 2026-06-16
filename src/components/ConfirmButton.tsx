"use client";

type Props = {
  action: () => void;
  confirmText: string;
  children: React.ReactNode;
  className?: string;
};

/**
 * 带二次确认的提交按钮，用于删除等危险操作。
 */
export default function ConfirmButton({
  action,
  confirmText,
  children,
  className = "btn-danger",
}: Props) {
  return (
    <form action={action}>
      <button
        type="submit"
        className={className}
        onClick={(e) => {
          if (!window.confirm(confirmText)) {
            e.preventDefault();
          }
        }}
      >
        {children}
      </button>
    </form>
  );
}
