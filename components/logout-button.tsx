"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      style={{ all: "unset", cursor: "pointer", color: "var(--accent)" }}
      onClick={async () => {
        setPending(true);
        await fetch("/api/auth/logout", { method: "POST" });
        router.replace("/admin/login");
        router.refresh();
        setPending(false);
      }}
      disabled={pending}
    >
      {pending ? "退出中…" : "退出登录"}
    </button>
  );
}
