"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const usernameRef = useRef<HTMLInputElement>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const username = String(fd.get("username") ?? "").trim();
    const password = String(fd.get("password") ?? "");
    // 空表单不发请求（界面稿 P7 空态）
    if (!username || !password) {
      setError("请输入账号与密码后再登录");
      for (const el of [usernameRef.current, passwordRef.current]) el?.setAttribute("aria-invalid", "true");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        router.replace("/admin");
        router.refresh();
        return;
      }
      const data = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(data?.error?.message ?? "登录失败，请重试");
      // 失败清空密码、保留账号（界面稿 P7 错误态）
      if (passwordRef.current) {
        passwordRef.current.value = "";
        passwordRef.current.setAttribute("aria-invalid", "true");
        passwordRef.current.focus();
      }
    } catch {
      setError("网络错误，没连上服务");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      {error ? (
        <div className="alert">
          <span>{error}</span>
        </div>
      ) : null}

      <div className="field">
        <label htmlFor="username">用户名</label>
        <input id="username" name="username" ref={usernameRef} autoComplete="username" defaultValue="" required />
      </div>
      <div className="field">
        <label htmlFor="password">密码</label>
        <input id="password" name="password" ref={passwordRef} type="password" autoComplete="current-password" required />
      </div>

      <button className="submit" type="submit" disabled={pending}>
        {pending ? (
          <>
            <span className="spinner" />
            正在验证…
          </>
        ) : (
          "进入"
        )}
      </button>
    </form>
  );
}
