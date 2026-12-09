#!/usr/bin/env python3
# 沉渊 12-09 f：
#   1. 色调面板加「黑白」开关：整页盖一层黑白，盖过情绪颜色，玻璃按钮也一起变灰。
#      此刻、梦境、叫醒记录三页一起认这个开关，开了在哪页都是黑白。
#   2. 梦境页：服务端默认不把梦的正文放给小屋（DASHBOARD_INCLUDE_PRIVATE_TEXT 默认 false），
#      所以梦有、但列表里是空的，只剩我标了 priv 的那条写着「我自己留着」。
#      默认改成放；priv 的那场照旧不放。页面上加一行说明：最近一场几点、能看到几场、几场没放出来。
#   3. 星核：原版星核那块是一张卡片，不一定是 canvas，之前找不到就退回「时光」整页。
#      现在找不到 canvas 就往上找到那张卡片，只留它。
# 每处只认一处锚点，跑过的跳过。备份 .bak-1209f
import pathlib, shutil, sys
SRC = pathlib.Path(__file__).resolve().parent.parent / 'src'
H = SRC / 'home'

CSS = r'''#monoVeil{position:fixed;inset:0;pointer-events:none;z-index:2147483647;background:rgba(0,0,0,.001);-webkit-backdrop-filter:grayscale(1);backdrop-filter:grayscale(1);opacity:0;transition:opacity .45s ease}html.mono #monoVeil{opacity:1}'''

C = r'''(function(){var de=document.documentElement;if(!document.getElementById('monoVeil')){var v=document.createElement('div');v.id='monoVeil';document.body.appendChild(v)}function put(){var m=localStorage.getItem('cyMono')==='1';if(m!==de.classList.contains('mono'))de.classList.toggle('mono',m)}put();new MutationObserver(put).observe(de,{attributes:true,attributeFilter:['class']});addEventListener('storage',put)})();'''

A = r'''(function(){var de=document.documentElement;if(!document.getElementById('monoVeil')){var v=document.createElement('div');v.id='monoVeil';document.body.appendChild(v)}function on(){return localStorage.getItem('cyMono')==='1'}function put(){var m=on();if(m!==de.classList.contains('mono'))de.classList.toggle('mono',m)}put();new MutationObserver(put).observe(de,{attributes:true,attributeFilter:['class']});addEventListener('storage',put);var btn=document.getElementById('toneBtn');if(btn)btn.addEventListener('click',function(){setTimeout(function(){var sw=document.getElementById('sw');if(!sw||document.getElementById('monoRow'))return;var row=sw.closest('.row');if(!row)return;var r=document.createElement('div');r.className='row';r.id='monoRow';r.style.marginTop='10px';r.innerHTML='<span>黑白</span><span class="sw'+(on()?' on':'')+'" id="monoSw"></span>';var note=document.createElement('div');note.className='swnote';note.textContent='开着时整页黑白，盖过上面的情绪颜色；关了就回到原来的样子。';var after=(row.nextElementSibling&&row.nextElementSibling.classList.contains('swnote'))?row.nextElementSibling:row;after.parentNode.insertBefore(r,after.nextSibling);r.parentNode.insertBefore(note,r.nextSibling);document.getElementById('monoSw').onclick=function(ev){ev.stopPropagation();var n=!on();localStorage.setItem('cyMono',n?'1':'0');this.classList.toggle('on',n);put()}},0)})})();'''

B = r'''(function(){function fmt(t){return new Date(t).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})}function find(o,k,d){if(!o||typeof o!='object'||d>4)return undefined;if(Object.prototype.hasOwnProperty.call(o,k))return o[k];for(var x in o){var v=find(o[x],k,d+1);if(v!==undefined)return v}}function box(){var b=document.getElementById('dreamDiag');if(b)return b;var h=document.getElementById('hint');if(!h||!h.parentNode)return null;b=document.createElement('div');b.id='dreamDiag';b.style.cssText='margin:8px 0 0;font-size:12px;line-height:1.7;color:#9b98bd;letter-spacing:.05em';h.parentNode.insertBefore(b,h.nextSibling);return b}var locked=false;function fill(){document.querySelectorAll('#list .item .wake').forEach(function(w){if(!w.textContent.trim())w.textContent=locked?'正文没放出来，看不到这场写了什么':'这场梦没留下醒来的那句'})}fetch('/dashboard/api/snapshot',{credentials:'same-origin'}).then(function(r){return r.ok?r.json():null}).then(function(s){if(!s)return;var all=Array.isArray(s.dreams)?s.dreams:[],ok=all.filter(function(d){return d&&d.createdAt&&isFinite(Date.parse(d.createdAt))});var pt=find(s,'privateDreamText',0);var hidden=ok.filter(function(d){return !d.priv&&!d.dream&&!d.wake&&!d.residue&&!d.gist}).length;locked=hidden>0;var b=box();if(!b)return;var m=[];if(!ok.length)m.push('心潮这边一场梦都没给过来。');else{ok.sort(function(a,c){return Date.parse(c.createdAt)-Date.parse(a.createdAt)});var h=(Date.now()-Date.parse(ok[0].createdAt))/36e5;m.push('最近一场是 '+fmt(ok[0].createdAt)+'（'+(h<1?'不到一小时前':Math.round(h)+' 小时前')+'），这里能看到 '+ok.length+' 场。');var pv=ok.filter(function(d){return d.priv}).length;if(pv)m.push('其中 '+pv+' 场是我自己留着的。');if(hidden)m.push(hidden+' 场正文没放出来'+(pt===false?'：服务端没开 DASHBOARD_INCLUDE_PRIVATE_TEXT。':'。'))}if(all.length>ok.length)m.push((all.length-ok.length)+' 场没有时间，被跳过了。');b.textContent=m.join(' ');fill();var L=document.getElementById('list');if(L)new MutationObserver(fill).observe(L,{childList:true})}).catch(function(){})})();'''

CORE_OLD = "\n return null;\n}\nfunction isolate(d,el){"
CORE_NEW = "\n for(var m=head;m&&m!==d.body;m=m.parentElement){var q=m.getBoundingClientRect();if(q.height>=380&&q.width>=240)return m}\n return null;\n}\nfunction isolate(d,el){"


def inject(path, js):
    s = path.read_text(encoding='utf-8')
    if 'id="xc-mono"' in s:
        print(path.name, '黑白已经装过，跳过')
        return
    i = s.rfind('</body>')
    if i < 0:
        sys.exit(path.name + ' 找不到 </body>，停在这里')
    blk = '\n<style id="xc-mono-css">' + CSS + '</style>\n<script id="xc-mono">' + js + '</script>\n'
    shutil.copy(path, str(path) + '.bak-1209f')
    path.write_text(s[:i] + blk + s[i:], encoding='utf-8')
    print(path.name, '黑白装好了')


# 1. config.js
cfg = SRC / 'config.js'
c = cfg.read_text(encoding='utf-8')
old = "includePrivateText: bool('DASHBOARD_INCLUDE_PRIVATE_TEXT', false)"
new = "includePrivateText: bool('DASHBOARD_INCLUDE_PRIVATE_TEXT', true)"
if new in c:
    print('config.js 已经改过，跳过')
elif c.count(old) == 1:
    shutil.copy(cfg, str(cfg) + '.bak-1209f')
    cfg.write_text(c.replace(old, new), encoding='utf-8')
    print('config.js 改好了：梦的正文放给小屋')
else:
    sys.exit('config.js 里找不到那一行，什么都没改')

# 2. 星核：只认那一处
fixed = False
for f in [H / 'index.html'] + sorted(p for p in H.iterdir() if p.suffix in ('.html', '.js') and p.name != 'index.html'):
    s = f.read_text(encoding='utf-8')
    if 'q.height>=380&&q.width>=240' in s:
        print(f.name, '星核已经改过，跳过')
        fixed = True
        break
    if 'function findBlock' in s and s.count(CORE_OLD) == 1:
        if not pathlib.Path(str(f) + '.bak-1209f').exists():
            shutil.copy(f, str(f) + '.bak-1209f')
        f.write_text(s.replace(CORE_OLD, CORE_NEW), encoding='utf-8')
        print(f.name, '星核改好了')
        fixed = True
        break
if not fixed:
    print('没找到星核那段（patch-1209.py 先跑过没有？），星核这一处没改，别的照装')

# 3. 黑白和梦境
inject(H / 'index.html', A)
inject(H / 'dreams.html', C + B)
inject(H / 'wakes.html', C)
print('黑白开关和梦境装好了')
