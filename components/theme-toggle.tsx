"use client";

import { useEffect, useState } from "react";

/** 明暗主题切换：写 <html data-theme> + localStorage，首屏值由 layout 内联脚本设置。 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    setTheme(current === "dark" ? "dark" : "light");
  }, []);

  return (
    <button
      className="icon-btn"
      type="button"
      aria-label={theme === "dark" ? "切换到亮色" : "切换到暗色"}
      aria-pressed={theme === "dark"}
      onClick={() => {
        const next = theme === "dark" ? "light" : "dark";
        setTheme(next);
        document.documentElement.dataset.theme = next;
        localStorage.setItem("theme", next);
      }}
    >
      {theme === "dark" ? "☀" : "◐"}
    </button>
  );
}
