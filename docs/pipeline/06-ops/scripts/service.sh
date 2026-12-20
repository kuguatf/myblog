#!/usr/bin/env bash
# 安装 / 卸载 launchd 服务：让博客开机自启、崩了自动拉起。
#
# 用法：
#   ./service.sh status      # 看标签、plist、进程、健康检查
#   ./service.sh install     # 生成 plist 并加载（会先让你确认）
#   ./service.sh restart     # 重启（改完 .env 或换版本用）
#   ./service.sh uninstall   # 卸载并删除 plist（会先让你确认）
#
# 只动 ~/Library/LaunchAgents/io.myblog.web.plist 这一个文件与这个标签，
# 不碰系统级 LaunchDaemons，不需要 sudo。

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)"
cd "$ROOT"

LABEL="io.myblog.web"
PORT="${PORT:-3100}"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
NODE="$(command -v node || true)"
LOG_DIR="$ROOT/logs"

die() { echo "✗ $1" >&2; exit 1; }

confirm() {
  printf '  %s [y/N] ' "$1"
  read -r ans
  [[ "$ans" == "y" || "$ans" == "Y" ]] || { echo "  已取消，未做任何改动。"; exit 0; }
}

case "${1:-status}" in
  status)
    echo "▸ 标签：$LABEL"
    if launchctl print "gui/$(id -u)/$LABEL" >/dev/null 2>&1; then
      echo "  状态：已加载"
      launchctl print "gui/$(id -u)/$LABEL" | grep -E "state =|pid =|last exit code" | sed 's/^/  /'
    else
      echo "  状态：未加载（当前是手动 npx next start 跑的？）"
    fi
    echo "▸ plist：$PLIST"
    [[ -f "$PLIST" ]] && sed -n '1,40p' "$PLIST" | sed 's/^/  /' || echo "  （不存在）"
    echo "▸ 健康："
    curl -sS --max-time 5 "http://127.0.0.1:$PORT/api/health" | sed 's/^/  /' || echo "  请求失败"
    ;;

  install)
    [[ -n "$NODE" ]] || die "找不到 node，先把 node 装好或修好 PATH"
    [[ -f "$ROOT/.next/BUILD_ID" ]] || die "还没有构建产物（.next/BUILD_ID 不存在），先跑 npm run build"
    echo "▸ 将要写入：$PLIST"
    echo "  命令：$NODE node_modules/next/dist/bin/next start -p $PORT"
    echo "  工作目录：$ROOT"
    echo "  日志：$LOG_DIR/myblog.{out,err}.log"
    confirm "确认安装并立即启动？"
    mkdir -p "$LOG_DIR" "$HOME/Library/LaunchAgents"
    cat > "$PLIST" <<PLIST_EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array>
    <string>$NODE</string>
    <string>$ROOT/node_modules/next/dist/bin/next</string>
    <string>start</string>
    <string>-p</string>
    <string>$PORT</string>
  </array>
  <key>WorkingDirectory</key><string>$ROOT</string>
  <key>EnvironmentVariables</key>
  <dict><key>NODE_ENV</key><string>production</string></dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><dict><key>SuccessfulExit</key><false/></dict>
  <key>StandardOutPath</key><string>$LOG_DIR/myblog.out.log</string>
  <key>StandardErrorPath</key><string>$LOG_DIR/myblog.err.log</string>
</dict>
</plist>
PLIST_EOF
    launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
    launchctl bootstrap "gui/$(id -u)" "$PLIST"
    echo "▸ 已加载，等 5 秒做健康检查…"
    sleep 5
    curl -sS --max-time 5 "http://127.0.0.1:$PORT/api/health" && echo || echo "✗ 健康检查失败，看 $LOG_DIR/myblog.err.log"
    ;;

  restart)
    launchctl kickstart -k "gui/$(id -u)/$LABEL" 2>/dev/null || die "服务未加载，先 ./service.sh install"
    echo "▸ 已重启，等 5 秒…"
    sleep 5
    curl -sS --max-time 5 "http://127.0.0.1:$PORT/api/health" && echo
    ;;

  uninstall)
    confirm "确认停止服务并删除 $PLIST？"
    launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
    rm -f "$PLIST"
    echo "✓ 已卸载（logs/ 与 data/ 保留）"
    ;;

  *) die "用法：$0 {status|install|restart|uninstall}" ;;
esac
