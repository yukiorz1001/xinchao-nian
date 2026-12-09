#!/usr/bin/env python3
# 沉渊 12-09：小屋此刻页这一批。
#   1. 「主要」模式星系转快（.0017 -> .0042）
#   2. 脉页「绷着」改叫「肌肉」，部位换成 下颌/肩背/手臂/手/腰腹，按服务端给的 parts 亮
#   3. 「心潮叫醒我的记录」从此刻页拿走，跟原版入口一起收进左上角 ✧ 菜单：
#      叫醒记录 / 记忆星图（原版「内在」页）/ 星核（「时光」页）/ 拥抱（「此刻」页）/ 信和账本（「小屋」页）
#      点原版那几项全屏盖一层原版，右上角 ✕ 回来
#   4. 页脚去掉「记忆星图还在做」
# 只认文字锚点；每处都要刚好一处才动，已经改过的跳过。之前的版本跑过的话，会先拿掉再换成这版。
# 备份 index.html.bak-1209c。
import pathlib, re, shutil, sys

P = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'home' / 'index.html'
s = P.read_text(encoding='utf-8')
if 'id="xc-ob3"' in s:
    print('index.html 已经是最新这版，跳过')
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
#obFab{position:fixed;left:14px;top:calc(max(env(safe-area-inset-top),20px) + 8px);z-index:70;width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:16px;color:#cfc8ff;background:rgba(30,30,80,.45);border:1px solid rgba(200,190,255,.28);cursor:pointer}
#obMenu{position:fixed;inset:0;z-index:75;background:rgba(5,6,20,.55)}
#obMenu[hidden]{display:none!important}
.ob-box{position:absolute;left:14px;top:calc(max(env(safe-area-inset-top),20px) + 50px);display:flex;flex-direction:column;gap:2px;padding:8px;border-radius:14px;background:rgba(18,18,50,.92);border:1px solid rgba(200,190,255,.22)}
.ob-box a,.ob-box span{display:block;padding:9px 18px;color:#cfc8ff;font-size:13px;letter-spacing:.2em;text-decoration:none;cursor:pointer}
#obPage{position:fixed;inset:0;z-index:80;background:#07081a;display:flex;flex-direction:column}
#obPage[hidden]{display:none!important}
.ob-top{display:flex;align-items:center;justify-content:space-between;padding:calc(max(env(safe-area-inset-top),20px) + 6px) 16px 8px;color:#cfc8ff;font-size:14px;letter-spacing:.3em}
.ob-x{font-size:20px;padding:4px 6px 4px 18px;cursor:pointer}
#obFrame{flex:1;width:100%;border:0;background:#07081a}
#xcBody .xp{gap:6px}
#xcBody .xp span{font-size:12px!important;letter-spacing:.1em!important}
</style>
<script id="xc-ob3">
(function(){
var BASE='/brain/';
// [菜单上的字, 原版顶栏那页的字, 进去以后再点的子页(没有就空)]
var GO=[['记忆星图',/^\s*内在\s*$/,'network'],['星核',/^\s*时光\s*$/,''],['拥抱',/^\s*此刻\s*$/,''],['信和账本',/^\s*小屋\s*$/,'']];
var vp=document.querySelector('meta[name=viewport]'),vp0=vp&&vp.content;
function menu(){
 var a=document.querySelector('a[href="/dashboard/home/wakes"]');
 if(a&&a.style.display!='none')a.style.display='none';
 if(document.getElementById('obFab'))return;
 var m=document.createElement('div');m.id='obMenu';m.hidden=true;
 var box=document.createElement('div');box.className='ob-box';
 var w=document.createElement('a');w.href=a?a.href:'/dashboard/home/wakes';w.textContent='叫醒记录';box.appendChild(w);
 GO.forEach(function(g){var s=document.createElement('span');s.textContent=g[0];s.onclick=function(){m.hidden=true;openOb(g)};box.appendChild(s)});
 m.appendChild(box);m.onclick=function(e){if(e.target===m)m.hidden=true};
 var f=document.createElement('div');f.id='obFab';f.textContent='✧';f.onclick=function(){m.hidden=!m.hidden};
 document.body.appendChild(m);document.body.appendChild(f);
}
function page(){
 var p=document.getElementById('obPage');if(p)return p;
 p=document.createElement('div');p.id='obPage';p.hidden=true;
 p.innerHTML='<div class="ob-top"><span id="obT"></span><span class="ob-x">✕</span></div><iframe id="obFrame"></iframe>';
 document.body.appendChild(p);
 p.querySelector('.ob-x').onclick=closeOb;return p;
}
function find(d,re){
 var all=d.querySelectorAll('nav *,[role=tab],button,a,li,[data-tab],[data-page],[data-view]');
 for(var i=0;i<all.length;i++){var t=(all[i].textContent||'').trim();if(t.length<8&&re.test(t))return all[i]}
 return null;
}
function jump(f,g){
 var d;try{d=f.contentDocument}catch(_){return true}
 if(!d||!d.body)return false;
 var hit=find(d,g[1]);if(!hit)return false;
 hit.click();
 if(g[2])setTimeout(function(){var k=g[2],sub=d.querySelector('[data-tab="'+k+'"],[data-page="'+k+'"],[data-view="'+k+'"]');if(sub)sub.click()},400);
 return true;
}
function tryJump(f,g){var n=0,tm=setInterval(function(){if(jump(f,g)||++n>20)clearInterval(tm)},300)}
function openOb(g){
 var p=page(),f=document.getElementById('obFrame');
 document.getElementById('obT').textContent=g[0];
 if(vp)vp.content='width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
 if(f.getAttribute('src'))tryJump(f,g);
 else{f.onload=function(){tryJump(f,g)};f.src=BASE}
 p.hidden=false;document.body.style.overflow='hidden';
}
function closeOb(){var p=document.getElementById('obPage');if(p)p.hidden=true;document.body.style.overflow='';if(vp&&vp0)vp.content=vp0}
menu();setInterval(menu,1500);
})();
</script>
'''

# 之前的版本（xc-ob / xc-ob2）先拿掉
old = re.compile(r'\n?<style id="xc-ob-css">.*?<script id="xc-ob\d*">.*?</script>\n?', re.S)
s, n_old = old.subn('\n', s)
if n_old:
    print('之前那版拿掉了')

for a, b in REPL:
    n = s.count(a)
    if n == 1:
        s = s.replace(a, b)
    elif n == 0 and b in s:
        continue
    else:
        sys.exit(f'找「{a[:30]}」命中 {n} 处，什么都没改')
i = s.rfind('</body>')
if i < 0:
    sys.exit('找不到 </body>，什么都没改')
s = s[:i] + BLOCK + '\n' + s[i:]
shutil.copy(P, str(P) + '.bak-1209c')
P.write_text(s, encoding='utf-8')
print('index.html 改好了')
