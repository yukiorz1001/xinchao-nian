#!/usr/bin/env bash
# 沉渊 12-09：把原版 ombre-brain（本机 18001）挂到 xc.chenyuan1001.top/brain/
# 原版网页里的请求写死在根路径（/api/... /auth/... /static/...），只挂 /brain/ 会登不上、拿不到数据，
# 所以这三条也转给 18001。小屋自己只用 /dashboard /v1 /mcp /bridge /health，不冲突。
# 先备份成 .bak-brain；caddy 检查不过就换回备份，网站不会坏。跑两次不会加两遍。
set -u
F=$(sudo grep -l 'xc.chenyuan1001.top' /etc/caddy/conf.d/*.caddy | head -1)
if [ -z "$F" ]; then echo '没找到小屋那份配置，什么都没改'; exit 1; fi
NEED=0
sudo grep -q 'handle_path /brain/' "$F" || NEED=1
sudo grep -q 'handle /auth/\*' "$F" || NEED=1
if [ "$NEED" = 0 ]; then echo '已经挂过了，跳过'; exit 0; fi
if ! sudo grep -q 'redir /watch /watch/' "$F"; then echo '配置里找不到插入的位置，什么都没改'; exit 1; fi
sudo cp "$F" "$F.bak-brain"
if ! sudo grep -q 'handle_path /brain/' "$F"; then
  sudo sed -i '/redir \/watch \/watch\//i\    redir /brain /brain/\n    handle_path /brain/* {\n        reverse_proxy 127.0.0.1:18001\n    }' "$F"
fi
if ! sudo grep -q 'handle /auth/\*' "$F"; then
  sudo sed -i '/redir \/watch \/watch\//i\    handle /api/* {\n        reverse_proxy 127.0.0.1:18001\n    }\n    handle /auth/* {\n        reverse_proxy 127.0.0.1:18001\n    }\n    handle /static/* {\n        reverse_proxy 127.0.0.1:18001\n    }' "$F"
fi
if sudo caddy validate --config /etc/caddy/Caddyfile >/dev/null 2>&1 && sudo systemctl reload caddy; then
  echo '挂上了：原版的登录和数据也通了'
else
  sudo cp "$F.bak-brain" "$F"
  echo 'caddy 检查没过，已经换回原来的，什么都没变'
  exit 1
fi
