# ADR-0005: 界面技术栈 — Tailwind v4 + 自建设计令牌，不引组件库

- 状态：已接受
- 日期：2026-12-20
- 决策者：用户（闸门 2 前问答确认）
- 相关阶段：2 / 3 / 4a / 6
- 取代/被取代：无

## 背景

界面约束（`00-requirements.md` 界面清单下方）：杂志排版 = display 级大标题 + 大图首屏 + 不对称栅格，正文收敛 760px，正文衬线、UI 无衬线，明暗双主题跟随系统且可手动切换并记忆，375/768/1280 三档响应式，对比度 ≥ 4.5:1，键盘可达。

## 决策

- **Tailwind CSS 4.3.x**（CSS-first 配置，`@theme` 定义令牌），不使用 `tailwind.config.js` 旧式写法。
- 设计令牌集中在 `app/styles/tokens.css`：颜色（含 `--color-*` 明暗两套）、字号阶梯（display / h1 / h2 / body / small）、行高、间距、圆角、容器宽度。
- 明暗主题：`<html data-theme="light|dark">`，首屏内联脚本读 `localStorage` 优先、否则 `prefers-color-scheme`，避免闪烁；切换按钮记忆选择。
- 组件：**不引第三方组件库**，全站自建约 12 个原子组件（Button / Input / Tag / Card / Pagination / Dialog / Toast / Skeleton / Header / Footer / ThemeToggle / Prose）。
- 排版正文用 `@tailwindcss/typography` 的 `prose` 作为基线，再按令牌覆写。
- 字体：正文衬线用系统可用的 `Source Serif 4` 经 `next/font` 自托管子集；UI 无衬线用 `Inter`。

## 备选方案

- **shadcn/ui**：组件开箱即用，但默认视觉是 SaaS 圆角卡片风，杂志感需大量覆写，且会带进 Radix 全套体积与"两套设计语言打架"的风险。否决。
- **纯 CSS Modules**：无额外构建依赖，但三档响应式 + 明暗变量 + 密集排版utility 手写重复量巨大，单人维护成本高。否决。
- **MUI / Chakra**：主题体系强，但杂志式非对称布局要一路 `sx` 覆盖，产出 HTML 类名不可读。否决。

## 理由与后果

理由：杂志排版大量依赖一次性布局微调，utility 的成本最低；令牌集中在 CSS 变量里，明暗切换只是换一组变量，不用维护两套类名；不引组件库让"12 个原子组件"成为可控面积。

负面后果：可访问性（焦点环、对话框焦点陷阱、`aria-*`）要自己写对，不能靠库兜底——阶段 6 的界面轴必须逐条检查；Tailwind 4 的 CSS-first 配置与网上大量 v3 教程不兼容，排障要注意版本。

触发重新评估的条件：需要复杂数据表格/虚拟滚动，或团队扩到多人需要统一组件库。

## 引用

被 `01-selection.md`、`02-ui/`、`03-code.md`、`05-review.md`（界面轴）引用。
