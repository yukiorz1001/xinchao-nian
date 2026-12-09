#!/usr/bin/env python3
# 沉渊 12-09 i：✧ 菜单里的「记忆星图」改成直接打开 xinchaomind.uk（她自己那张星图），
#   不再进 /brain/ 那个 OB 后台；「星核」「信和账本」也是进 /brain/ 的，一起撤掉。
#   xinchaomind 不能嵌进小屋里：iPhone Safari 不给嵌进来的别家网站带登录，嵌进去只会是登录页，所以新开一页。
# 每处要刚好命中一处才动，跑过的跳过。备份 index.html.bak-1209i2
import pathlib, shutil, sys
P = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'home' / 'index.html'
s = P.read_text(encoding='utf-8')
if '/*xc-i*/' in s:
    print('patch-1209i 已经装过，跳过')
    sys.exit(0)
REPL = [
    ("var GO=[['记忆星图','内在','星图','network-view'],['星核','时光','星核',''],['信和账本','小屋','','']];",
     "/*xc-i*/var GO=[['记忆星图','','','']];"),
    ("s.onclick=function(){m.hidden=true;openOb(g)};",
     "s.onclick=function(){m.hidden=true;window.open('https://xinchaomind.uk/','_blank','noopener')};"),
]
for a, b in REPL:
    n = s.count(a)
    if n != 1:
        sys.exit('找「%s」命中 %d 处，什么都没改' % (a[:24], n))
for a, b in REPL:
    s = s.replace(a, b)
shutil.copy(P, str(P) + '.bak-1209i2')
P.write_text(s, encoding='utf-8')
print('1209i 装好了：记忆星图直接打开 xinchaomind，/brain/ 的入口撤了')
