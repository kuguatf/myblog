#!/usr/bin/env bash
# 健康检查 + 失败时的现场取证。只读，不改任何状态。
#
# 用法：
#   ./healthcheck.sh                 # 查一次，健康退出 0，不健康退出 1
#   ./healthcheck.sh --quiet         # 只在异常时输出（给定时任务用）
#   BASE=http://127.0.0.1:3100 ./healthcheck.sh
#
# 不健康时打印：端口占用、进程、日志尾、数据库与 WAL 体积、磁盘余量、.env 键名（不含值）。

set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)"
cd "$ROOT"

BASE="${BASE:-http://127.0.0.1:3100}"
QUIET=0
[[ "${1:-}" == "--quiet" ]] && QUIET=1

DATA_DIR="${DATA_DIR:-$(sed -n 's/^DATA_DIR=//p' .env 2>/dev/null | head -1)}"
DATA_DIR="${DATA_DIR:-data}"

BODY_FILE="$(mktemp)"
trap 'rm -f "$BODY_FILE"' EXIT

CODE="$(curl -sS -o "$BODY_FILE" -w '%{http_code}' --max-time 5 "$BASE/api/health" 2>/dev/null)"
# curl 连不上时 -w 仍会打出 000，可能是空串（没输出），统一成 000
CODE="${CODE:-000}"
BODY="$(head -c 400 "$BODY_FILE" 2>/dev/null || true)"

if [[ "$CODE" == "200" ]] && grep -q '"status":"ok"' <<<"$BODY"; then
  ((QUIET)) || echo "✓ 健康：$BASE/api/health 200 · $BODY"
  exit 0
fi

# ── 以下只在异常时执行 ──────────────────────────────────────────────
echo "✗ 不健康：$BASE/api/health → HTTP $CODE"
echo "  响应：${BODY:-（空）}"

PORT="${BASE##*:}"
PORT="${PORT%%/*}"

echo
echo "── 端口 $PORT ──"
lsof -nP -iTCP:"$PORT" -sTCP:LISTEN 2>/dev/null || echo "  没有进程在监听 $PORT"

echo
echo "── next 进程 ──"
pgrep -fl "next-server|next start" 2>/dev/null || echo "  没有 next 进程"

echo
echo "── 最近 20 行日志 ──"
for log in /tmp/myblog-start.log "$ROOT"/logs/*.log; do
  [[ -f "$log" ]] || continue
  echo "  [$log]"
  tail -n 20 "$log" | sed 's/^/    /'
done
[[ -f /tmp/myblog-start.log || -d "$ROOT/logs" ]] || echo "  （没找到日志：launchd 下看 ~/Library/Logs/myblog*.log）"

echo
echo "── 数据 ──"
if [[ -f "$DATA_DIR/blog.db" ]]; then
  ls -lh "$DATA_DIR/blog.db"* 2>/dev/null | sed 's/^/  /'
  echo -n "  integrity_check: "
  sqlite3 "$DATA_DIR/blog.db" 'PRAGMA integrity_check;' 2>&1 | head -1
else
  echo "  找不到 $DATA_DIR/blog.db"
fi
df -h "$ROOT" | tail -1 | sed 's/^/  磁盘: /'

echo
echo "── .env 键名（值已隐去）──"
sed -n 's/^\([A-Z_][A-Z0-9_]*\)=.*/  \1/p' .env 2>/dev/null || echo "  没有 .env"

echo
echo "下一步：按 docs/pipeline/06-ops/runbook.md 的「快速定位」表处理。"
exit 1
