# T-08 健康检查与骨架期残留清理

- 目标：`/api/health` 真实探库（失败 503 degraded）；删掉 `components/state-bar.tsx`、`lib/shared/state.ts`、`lib/fixtures/`。
- 验收标准：（支撑 US 全部，无独立 AC）
- 完成判据：health 返回 `{status,db,uptime}`；`grep -r "lib/fixtures" app components lib` 无结果。
