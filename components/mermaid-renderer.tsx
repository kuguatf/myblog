"use client";

import { useEffect } from "react";

/**
 * 把 scopeId 范围内 <div class="mermaid"> 里的源码画成图。
 *
 * - mermaid 只在页面上真的存在图时才动态 import（约 1MB，不该进首屏）
 * - 源码留在 data-src，切换明暗主题时先还原文本再重画，颜色才跟着变
 * - 单张图语法错只影响它自己，错误直接写在该块里，不炸整页
 */
let mermaidLoader: Promise<typeof import("mermaid").default> | null = null;
function loadMermaid() {
  mermaidLoader ??= import("mermaid").then((m) => m.default);
  return mermaidLoader;
}

function theme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "neutral";
}

async function render(scope: HTMLElement, force: boolean) {
  const nodes = Array.from(scope.querySelectorAll<HTMLElement>("div.mermaid"));
  if (nodes.length === 0) return;

  for (const node of nodes) {
    const src = node.dataset.src;
    if (!src) continue;
    if (force) {
      node.textContent = src;
      delete node.dataset.processed;
    }
  }

  const pending = nodes.filter((n) => !n.dataset.processed && n.dataset.src);
  if (pending.length === 0) return;

  const mermaid = await loadMermaid();
  mermaid.initialize({
    startOnLoad: false,
    theme: theme(),
    securityLevel: "strict",
    fontFamily: "inherit",
  });

  for (const node of pending) {
    try {
      const { svg } = await mermaid.render(`m-${Math.random().toString(36).slice(2, 9)}`, node.dataset.src!);
      node.innerHTML = svg;
      node.dataset.processed = "1";
    } catch (e) {
      node.innerHTML = `<span class="mermaid-error">图表语法有误：${String(
        e instanceof Error ? e.message : e,
      ).slice(0, 300)}</span>`;
      node.dataset.processed = "1";
    }
  }
}

export function MermaidRenderer({ scopeId, trigger }: { scopeId: string; trigger?: string }) {
  useEffect(() => {
    const scope = document.getElementById(scopeId);
    if (!scope) return;
    let alive = true;

    if (scope.querySelector("div.mermaid")) {
      void render(scope, false).catch(() => {});
    }

    // 主题切换：<html data-theme> 变了就按新主题重画
    const seen = { theme: document.documentElement.dataset.theme };
    const obs = new MutationObserver(() => {
      if (!alive) return;
      const next = document.documentElement.dataset.theme;
      if (next === seen.theme) return;
      seen.theme = next;
      void render(scope, true).catch(() => {});
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return () => {
      alive = false;
      obs.disconnect();
    };
    // trigger 变化表示预览 HTML 被整体替换过，需要重新扫一遍
  }, [scopeId, trigger]);

  return null;
}
