#!/usr/bin/env bash
# 告警探针：跑 healthcheck.sh --quiet，连续 2 次失败才写告警，连续 2 次成功写恢复。
# 由 launchd 每 300 秒调用一次（见同目录 README.md）。

set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)"
cd "$ROOT"

LOG_DIR="$ROOT/logs"
LOG="$LOG_DIR/alerts.log"
STATE="$LOG_DIR/.alert-state"      # 内容是 "ok" 或 "bad" 以及已经连续几次
mkdir -p "$LOG_DIR"

if bash docs/pipeline/06-ops/scripts/healthcheck.sh --quiet >/tmp/myblog-hc.out 2>&1; then
  NOW=ok
else
  NOW=bad
fi

STREAK=0
LAST=ok
if [[ -f "$STATE" ]]; then
  read -r LAST STREAK < "$STATE" || true
fi

if [[ "$NOW" == "$LAST" ]]; then
  STREAK=$((STREAK + 1))
else
  STREAK=1
  LAST="$NOW"
fi
echo "$LAST $STREAK" > "$STATE"

TS="$(date '+%Y-%m-%d %H:%M:%S')"

if [[ "$NOW" == "bad" && "$STREAK" -ge 2 ]]; then
  DETAIL="$(sed -n '1,12p' /tmp/myblog-hc.out | tr '\n' ' ')"
  printf '%s ALERT 连续 %s 次探活失败 · %s\n' "$TS" "$STREAK" "$DETAIL" >> "$LOG"
  # macOS 通知中心（没有 osascript 就只记日志）
  command -v osascript >/dev/null 2>&1 && \
    osascript -e "display notification \"连续 $STREAK 次探活失败，详见 logs/alerts.log\" with title \"fang·notes 挂了\"" >/dev/null 2>&1 || true
elif [[ "$NOW" == "ok" && "$STREAK" -ge 2 && "$LAST" == "ok" ]]; then
  # 只在「刚恢复」那一刻写一次：上一次状态是 bad 时被覆盖了，这里用 STREAK==2 近似
  [[ "$STREAK" -eq 2 ]] && printf '%s RECOVERED 探活恢复\n' "$TS" >> "$LOG"
fi
