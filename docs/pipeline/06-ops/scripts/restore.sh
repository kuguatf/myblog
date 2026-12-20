#!/usr/bin/env bash
# 从备份恢复数据库与上传目录。默认「演练」：只检查不落地。
#
# 用法：
#   ./restore.sh --check backups/20261221-003000      # 演练：校验备份完整性、列出将改动的文件
#   ./restore.sh backups/20261221-003000              # 真恢复（会二次确认，并把现状挪到 data.broken-<时间戳>）
#
# 恢复前会尝试停掉 launchd 服务；恢复后重启并做健康检查。

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)"
cd "$ROOT"

MODE="apply"
if [[ "${1:-}" == "--check" ]]; then MODE="check"; shift; fi
SRC="${1:-}"
LABEL="io.myblog.web"

[[ -n "$SRC" ]] || { echo "用法：$0 [--check] <备份目录>" >&2; exit 1; }
[[ -f "$SRC/blog.db" ]] || { echo "✗ $SRC 里没有 blog.db" >&2; exit 1; }

DATA_DIR="${DATA_DIR:-$(sed -n 's/^DATA_DIR=//p' .env 2>/dev/null | head -1)}"
DATA_DIR="${DATA_DIR:-data}"

CHECK="$(sqlite3 "$SRC/blog.db" 'PRAGMA integrity_check;' 2>&1 | head -1)"
echo "▸ 备份：$SRC"
echo "  integrity_check: $CHECK"
[[ "$CHECK" == "ok" ]] || { echo "✗ 备份本身就是坏的，拒绝恢复" >&2; exit 1; }
echo "  posts: $(sqlite3 "$SRC/blog.db" 'SELECT count(*) FROM posts;' 2>/dev/null || echo '?')"
echo "  uploads: $( [[ -d "$SRC/uploads" ]] && du -sh "$SRC/uploads" | awk '{print $1}' || echo '无')"
echo "  将写入：$DATA_DIR/blog.db 与 $DATA_DIR/uploads/"

if [[ "$MODE" == "check" ]]; then
  echo "✓ 演练通过，未改动任何文件。去掉 --check 才会真正恢复。"
  exit 0
fi

printf '  确认用这份备份覆盖 %s ？ [y/N] ' "$DATA_DIR"
read -r ans
[[ "$ans" == "y" || "$ans" == "Y" ]] || { echo "  已取消。"; exit 0; }

echo "▸ 停服务"
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || echo "  （服务未加载，跳过）"
lsof -ti tcp:"${PORT:-3100}" 2>/dev/null | xargs kill 2>/dev/null || true
sleep 1

SAFE="$DATA_DIR.broken-$(date +%Y%m%d-%H%M%S)"
echo "▸ 现状挪到 $SAFE"
mkdir -p "$SAFE"
[[ -f "$DATA_DIR/blog.db" ]] && mv "$DATA_DIR/blog.db" "$SAFE/" || true
ls "$DATA_DIR"/blog.db-* >/dev/null 2>&1 && mv "$DATA_DIR"/blog.db-* "$SAFE/" || true
[[ -d "$DATA_DIR/uploads" ]] && mv "$DATA_DIR/uploads" "$SAFE/" || true

echo "▸ 拷回备份"
cp "$SRC/blog.db" "$DATA_DIR/blog.db"
[[ -d "$SRC/uploads" ]] && cp -R "$SRC/uploads" "$DATA_DIR/uploads" || true

echo "▸ 校验恢复结果"
CHECK2="$(sqlite3 "$DATA_DIR/blog.db" 'PRAGMA integrity_check;' 2>&1 | head -1)"
[[ "$CHECK2" == "ok" ]] || { echo "✗ 恢复后校验失败：$CHECK2，现状在 $SAFE" >&2; exit 2; }
echo "  integrity_check: ok"

echo "▸ 重启"
if [[ -f "$HOME/Library/LaunchAgents/$LABEL.plist" ]]; then
  launchctl bootstrap "gui/$(id -u)" "$HOME/Library/LaunchAgents/$LABEL.plist" 2>/dev/null || true
  sleep 5
  curl -sS --max-time 5 "http://127.0.0.1:${PORT:-3100}/api/health" && echo
else
  echo "  服务未安装，手动起：npm run start"
fi

echo "✓ 恢复完成。旧数据保留在 $SAFE（确认无问题后再删）。"
