#!/usr/bin/env python3
# 沉渊 12-09 g：
#   1. 「更多」和拥抱只在登录以后出现：没登录时每 5 秒问一次 snapshot，拿到 200 才放出来，登上以后不再问。
#   2. 「连不上心潮：」后面是 429 的，改成说刷太快被挡了一下，不再当成连不上。
# 只认 patch-1209.py 装进去的那一行，跑过的跳过。备份 .bak-1209g
import pathlib, shutil, sys
P = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'home' / 'index.html'
s = P.read_text(encoding='utf-8')
if 'id="xc-g"' in s:
    print('patch-1209g 已经装过，跳过')
    sys.exit(0)
OLD = "function tick(){menu();hug()}\ntick();setInterval(tick,1500);"
NEW = r'''var AUTH=false,chk=0;function auth(){if(AUTH||Date.now()-chk<5000)return;chk=Date.now();fetch('/dashboard/api/snapshot',{credentials:'same-origin',cache:'no-store'}).then(function(r){if(r.ok)AUTH=true}).catch(function(){})}
function tick(){auth();var f=document.getElementById('obFab');if(!AUTH){if(f)f.style.display='none';var m=document.getElementById('obMenu');if(m)m.hidden=true;return}if(f&&f.style.display)f.style.display='';menu();hug()}
tick();setInterval(tick,1500);'''
FIX = r'''
<script id="xc-g">(function(){function fix(){var b=document.body;if(!b||b.textContent.indexOf('连不上心潮')<0)return;var w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT),n;while((n=w.nextNode())){var t=n.nodeValue;if(t.indexOf('连不上心潮')>=0&&/429/.test(t))n.nodeValue='刷得太快，被心潮挡了一下，等几秒再刷新'}}setInterval(fix,2000)})();</script>
'''
n = s.count(OLD)
if n != 1:
    sys.exit('index.html 里找「更多」那一行命中 %d 处（patch-1209.py 跑过没有？），什么都没改' % n)
i = s.rfind('</body>')
if i < 0:
    sys.exit('找不到 </body>，什么都没改')
shutil.copy(P, str(P) + '.bak-1209g')
s = s.replace(OLD, NEW)
i = s.rfind('</body>')
s = s[:i] + FIX + s[i:]
P.write_text(s, encoding='utf-8')
print('index.html 改好了：更多只在登录后出现，429 单独说')
