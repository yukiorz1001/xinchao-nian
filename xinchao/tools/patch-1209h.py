#!/usr/bin/env python3
# 沉渊 12-09h：原版 ombre-brain 登录页被锁(429)时，后端回的是 {error:'尝试过于频繁，请 N 秒后再试'} + Retry-After，
# 但前端只读 d.detail，读不到就一律显示「密码错误」。这里改成：429 显示还要等几秒，其余先读 error 再读 detail。
# 只改 ombre-brain/frontend/dashboard.html 里 doLogin 的那一行；跑两次不会改两遍；命中不是 1 处就什么都不改。
import pathlib, shutil, sys

root = pathlib.Path(__file__).resolve().parents[2]
f = root / 'ombre-brain' / 'frontend' / 'dashboard.html'
if not f.exists():
    print('没找到 ombre-brain/frontend/dashboard.html，什么都没改'); sys.exit(1)
t = f.read_text(encoding='utf-8')
if 'xc-1209h' in t:
    print('1209h 已经装过了，跳过'); sys.exit(0)
old = "showAuthError(d.detail || '密码错误');"
new = ("/* xc-1209h */ { const ra = resp.headers.get('Retry-After'); "
       "showAuthError(resp.status === 429 ? ('尝试过于频繁，请 ' + (ra || '60') + ' 秒后再试，这段时间别再输') "
       ": (d.error || d.detail || '密码错误')); }")
n = t.count(old)
if n != 1:
    print(f'1209h 命中 {n} 处（应为 1），什么都没改'); sys.exit(1)
shutil.copy(f, str(f) + '.bak-1209h')
f.write_text(t.replace(old, new), encoding='utf-8')
print('1209h 装好了：原版登录页被锁时会说还要等几秒')
