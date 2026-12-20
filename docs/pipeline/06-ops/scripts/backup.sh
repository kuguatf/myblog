#!/usr/bin/env bash
# 备份：SQLite 热备份（.backup，WAL 安全）+ 上传目录增量同步 + 完整性校验 + 轮转。
#
# 用法：
#   ./backup.sh                 # 备份到 backups/<时间戳>/
#   ./backup.sh /Volumes/nas/blog-backups   # 备份到 NAS 等其他位置
#   KEEP=30 ./backup.sh         # 保留最近 30 份（默认 14）
#
# 只读数据库、只写备份目录，可随时执行（服务运行中也能跑）。

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)"
cd "$ROOT"

# DATA_DIR 以 .env 为准，缺省与 lib/shared/env.ts 的默认值一致
DATA_DIR="${DATA_DIR:-$(sed -n 's/^DATA_DIR=//p' .env 2>/dev/null | head -1)}"
DATA_DIR="${DATA_DIR:-data}"
KEEP="${KEEP:-14}"

if [[ ! -f "$DATA_DIR/blog.db" ]]; then
  echo "✗ 找不到数据库：$DATA_DIR/blog.db（当前目录 $ROOT）" >&2
  echo "  若数据库在别处，用 DATA_DIR=/绝对/路径 再跑一次。" >&2
  exit 1
fi

DEST_ROOT="${1:-$ROOT/backups}"
STAMP="$(date +%Y%m%d-%H%M%S)"
DEST="$DEST_ROOT/$STAMP"
mkdir -p "$DEST"

echo "▸ 备份 $DATA_DIR/blog.db → $DEST/blog.db"

# .backup 走 SQLite 自己的备份 API：WAL 里未 checkpoint 的页也会被带上，
# 直接 cp 数据库文件 + -wal 容易出现「恢复后少最新几笔」的假成功。
sqlite3 "$DATA_DIR/blog.db" ".backup '$DEST/blog.db'"

if [[ -d "$DATA_DIR/uploads" ]]; then
  echo "▸ 同步上传目录"
  rsync -a "$DATA_DIR/uploads/" "$DEST/uploads/"
else
  echo "  （没有 $DATA_DIR/uploads，跳过）"
fi

# 校验：备份文件必须能打开且通过 integrity_check
CHECK="$(sqlite3 "$DEST/blog.db" 'PRAGMA integrity_check;' 2>&1 | head -1)"
if [[ "$CHECK" != "ok" ]]; then
  echo "✗ 备份校验失败：$CHECK" >&2
  echo "  备份保留在 $DEST 供排查，未做轮转。" >&2
  exit 2
fi

POSTS="$(sqlite3 "$DEST/blog.db" 'SELECT count(*) FROM posts;' 2>/dev/null || echo '?')"
SIZE="$(du -sh "$DEST" | awk '{print $1}')"
echo "✓ 校验通过：integrity_check=ok，posts=${POSTS}，体积 ${SIZE}"

# 轮转：只删自己的时间戳目录，且只在本脚本指定的根下
if [[ -d "$DEST_ROOT" ]]; then
  # macOS 自带 bash 3.2 没有 mapfile，用 while-read 收集
  OLD=()
  while IFS= read -r d; do
    [[ -n "$d" ]] && OLD+=("$d")
  done < <(ls -1d "$DEST_ROOT"/[0-9]*-[0-9]* 2>/dev/null | sort -r | tail -n +$((KEEP + 1)))
  if ((${#OLD[@]})); then
    echo "▸ 轮转：删除 ${#OLD[@]} 份旧备份（保留最近 $KEEP 份）"
    printf '  - %s\n' "${OLD[@]}"
    rm -rf -- "${OLD[@]}"
  fi
fi

echo "✓ 完成：${DEST}"
