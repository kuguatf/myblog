# 告警

单机博客没有 Prometheus 之类的东西，告警就一条：**站点探不通时，让我知道**。

## 规则

| 项 | 值 | 理由 |
|---|---|---|
| 检查方式 | `healthcheck.sh --quiet` 每 5 分钟 | 该脚本本身就是「探活 + 取证」，失败时人不用再跑第二遍 |
| 触发条件 | 连续 2 次失败（≈10 分钟） | 单次失败多半是重启窗口，避免噪音 |
| 判据 | HTTP 非 200，或 `status` 不是 `ok`（含 `degraded`） | `degraded` 意味着库坏了，比探不通更需要人 |
| 告警落地 | 写 `logs/alerts.log` + macOS 通知中心横幅 | 本机能看到即可，不引第三方服务 |
| 恢复通知 | 连续 2 次成功后追加一条 recovered | 避免「不知道好了没」 |

## 落地方式（launchd，用户级）

```bash
# 1) 装定时任务：每 300 秒跑一次
cat > ~/Library/LaunchAgents/io.myblog.watch.plist <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>io.myblog.watch</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>-lc</string>
    <string>/Users/fang/Documents/Dev/myblog/docs/pipeline/06-ops/alerts/watch.sh</string>
  </array>
  <key>StartInterval</key><integer>300</integer>
  <key>RunAtLoad</key><true/>
</dict>
</plist>
PLIST

launchctl bootstrap "gui/$(id -u)" ~/Library/LaunchAgents/io.myblog.watch.plist
```

## 怎么验证告警真的会响

```bash
PORT=3999 bash docs/pipeline/06-ops/alerts/watch.sh   # 故意指到不存在的端口
tail -n 20 logs/alerts.log                            # 应出现 ALERT 行
```

看完把 `logs/alerts.log` 里这条测试记录删掉即可。
