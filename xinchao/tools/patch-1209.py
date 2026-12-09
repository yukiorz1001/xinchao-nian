#!/usr/bin/env python3
# 沉渊 12-09：小屋此刻页这一批。
#   1. 「主要」模式星系转快（.0017 -> .0042）
#   2. 脉页「绷着」改叫「肌肉」，部位换成 下颌/肩背/手臂/手/腰腹，按服务端给的 parts 亮
#   3. 此刻页「心潮叫醒我的记录」下面加一排原版入口：记忆星图、人格、信、拥抱，点了全屏盖一层原版，右上角 ✕ 回来
#   4. 页脚去掉「记忆星图还在做」
# 只认文字锚点；每处都要刚好一处才动，全部找到才写。跑两次不会加两遍。备份 index.html.bak-1209。
import pathlib, shutil, sys

P = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'home' / 'index.html'
s = P.read_text(encoding='utf-8')
if 'id="xc-ob"' in s:
    print('index.html 已经改过，跳过')
    sys.exit(0)

PARTS = ['下颌', '肩背', '手臂', '手', '腰腹']
REPL = [
    ('const ORBIT_SPIN=.0017;', 'const ORBIT_SPIN=localStorage.xc_now==1?.0042:.0017;'),
    ('<span>绷着</span><b id="xcTe">—</b></div><div class="xp"><span id="xcP1">肩背</span><span id="xcP2">手臂</span></div>',
     '<span>肌肉</span><b id="xcTe">—</b></div><div class="xp">' + ''.join(f'<span data-p="{p}">{p}</span>' for p in PARTS) + '</div>'),
    ("document.getElementById('xcP1').className=t.value>=.2?'on':'';document.getElementById('xcP2').className=t.value>=.4?'on':''",
     "document.querySelectorAll('#xcBody .xp span').forEach(function(s){s.className=(t.parts||[]).indexOf(s.getAttribute('data-p'))>=0?'on':''})"),
    ('记忆星图和共读书库还在做 · ', '共读书库还在做 · '),
]

BLOCK = r'''
<style id="xc-ob-css">
#obBar{display:flex;justify-content:center;gap:8px;margin-top:14px;flex-wrap:wrap}
#obBar span{padding:5px 13px;border:1px solid rgba(200,190,255,.28);border-radius:14px;font-size:12px;letter-spacing:.18em;color:#cfc8ff;background:rgba(30,30,80,.3);cursor:pointer}
#obPage{position:fixed;inset:0;z-index:80;background:#07081a;display:flex;flex-direction:column}
#obPage[hidden]{display:none!important}
.ob-top{display:flex;align-items:center;justify-content:space-between;padding:calc(max(env(safe-area-inset-top),20px) + 6px) 16px 8px;color:#cfc8ff;font-size:14px;letter-spacing:.3em}
.ob-x{font-size:20px;padding:4px 6px 4px 18px;cursor:pointer}
#obFrame{flex:1;width:100%;border:0;background:#07081a}
#xcBody .xp{gap:6px}
#xcBody .xp span{font-size:12px!important;letter-spacing:.1em!important}
</style>
<script id="xc-ob">
(function(){
var BASE='/brain/';
var GO=[['记忆星图','network',/记忆网络|星图/],['人格','personality',/人格/],['信','letters',/^\s*信\s*$|写信/],['拥抱','hug',/拥抱|抱抱/]];
var vp=document.querySelector('meta[name=viewport]'),vp0=vp&&vp.content;
function bar(){
 if(document.getElementById('obBar'))return;
 var a=document.querySelector('a[href="/dashboard/home/wakes"]');if(!a)return;
 var b=document.createElement('div');b.id='obBar';
 GO.forEach(function(g){var s=document.createElement('span');s.textContent=g[0];s.onclick=function(){openOb(g)};b.appendChild(s)});
 a.parentNode.insertBefore(b,a.nextSibling);
}
function page(){
 var p=document.getElementById('obPage');if(p)return p;
 p=document.createElement('div');p.id='obPage';p.hidden=true;
 p.innerHTML='<div class="ob-top"><span id="obT"></span><span class="ob-x">✕</span></div><iframe id="obFrame"></iframe>';
 document.body.appendChild(p);
 p.querySelector('.ob-x').onclick=closeOb;return p;
}
function jump(f,g){
 var d;try{d=f.contentDocument}catch(_){return true}
 if(!d||!d.body)return false;
 var k=g[1],hit=d.querySelector('[data-tab="'+k+'"],[data-page="'+k+'"],[data-view="'+k+'"]');
 if(!hit){var all=d.querySelectorAll('button,a,[role=tab],li,[data-tab],[data-page],[data-view]');for(var i=0;i<all.length&&!hit;i++){var t=(all[i].textContent||'').trim();if(t.length<12&&g[2].test(t))hit=all[i]}}
 if(hit){hit.click();return true}return false;
}
function tryJump(f,g){var n=0,tm=setInterval(function(){if(jump(f,g)||++n>20)clearInterval(tm)},300)}
function openOb(g){
 var p=page(),f=document.getElementById('obFrame');
 document.getElementById('obT').textContent=g[0];
 if(vp)vp.content='width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
 if(f.getAttribute('src'))tryJump(f,g);
 else{f.onload=function(){tryJump(f,g)};f.src=BASE+(g[1]=='letters'?'#letters':'')}
 p.hidden=false;document.body.style.overflow='hidden';
}
function closeOb(){var p=document.getElementById('obPage');if(p)p.hidden=true;document.body.style.overflow='';if(vp&&vp0)vp.content=vp0}
bar();setInterval(bar,1500);
})();
</script>
'''

for a, _ in REPL:
    n = s.count(a)
    if n != 1:
        sys.exit(f'找「{a[:30]}」命中 {n} 处，不是 1 处，什么都没改')
for a, b in REPL:
    s = s.replace(a, b)
i = s.rfind('</body>')
if i < 0:
    sys.exit('找不到 </body>，什么都没改')
s = s[:i] + BLOCK + '\n' + s[i:]
shutil.copy(P, str(P) + '.bak-1209')
P.write_text(s, encoding='utf-8')
print('index.html 改好了')
