#!/usr/bin/env python3
# 沉渊 12-09：小屋此刻页这一批。
#   1. 「主要」模式星系转快（.0017 -> .0042）
#   2. 脉页「绷着」改叫「肌肉」，部位换成 下颌/肩背/手臂/手/腰腹，按服务端给的 parts 亮
#   3. 入口：右下角一颗暖色「✧ 更多」，点开是 叫醒记录 / 记忆星图 / 星核 / 信和账本
#      按钮层级压在所有弹层和子页（色调/欲望弹层 z5、脉页 z50、情绪详情 z60）下面，进子页就被盖住
#      记忆星图：进原版「内在」，认原版的 #network-view；没显示就先点「星图」小页，再只留它
#      星核：进「时光」，只留星核那块；信和账本：进原版「小屋」整页。找不到那一块就退回整页
#   4. 拥抱做进我们自己的此刻页（梦上面）
#   5. 页脚去掉「记忆星图还在做」
#   6. server.js：此刻页的 CSP 是 default-src 'none'，iframe 被挡成黑屏。给这一页加 frame-src 'self'
# 每处都要刚好一处才动，已经改过的跳过。之前的版本跑过的话，会先拿掉再换成这版。
import pathlib, re, shutil, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent / 'src'

# ---------- server.js：只给 /dashboard/home 那一页放行同源 iframe ----------
SV = ROOT / 'server.js'
sv = SV.read_text(encoding='utf-8')
CSP_OLD = "\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'\""
CSP_NEW = "\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; frame-src 'self'; base-uri 'none'\""
anchor = sv.find("./home/index.html'")
if anchor < 0:
    sys.exit('server.js 里找不到 ./home/index.html，什么都没改')
j = sv.find(CSP_OLD, anchor)
k = sv.find(CSP_NEW, anchor)
if k >= 0 and (j < 0 or k < j):
    print('server.js 已经放行过，跳过')
elif j < 0 or j - anchor > 600:
    sys.exit('server.js 里此刻页的 CSP 对不上，什么都没改')
else:
    shutil.copy(SV, str(SV) + '.bak-1209d')
    sv = sv[:j] + CSP_NEW + sv[j + len(CSP_OLD):]
    SV.write_text(sv, encoding='utf-8')
    print('server.js 改好了（此刻页放行同源 iframe）')

# ---------- index.html ----------
P = ROOT / 'home' / 'index.html'
s = P.read_text(encoding='utf-8')
if 'id="xc-ob7"' in s:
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
#obFab{position:fixed;right:18px;bottom:calc(env(safe-area-inset-bottom) + 22px);z-index:4;height:44px;padding:0 18px;border-radius:22px;display:flex;align-items:center;gap:6px;font-size:14px;letter-spacing:.2em;font-weight:500;color:#2a1630;background:linear-gradient(135deg,#ffd9a8,#ff9ec7);box-shadow:0 0 18px rgba(255,170,200,.55),0 4px 14px rgba(0,0,0,.45);cursor:pointer;user-select:none;-webkit-user-select:none}
#obMenu{position:fixed;inset:0;z-index:75;background:rgba(5,6,20,.55)}
#obMenu[hidden]{display:none!important}
.ob-box{position:absolute;right:18px;bottom:calc(env(safe-area-inset-bottom) + 76px);display:flex;flex-direction:column;gap:2px;padding:8px;border-radius:16px;background:rgba(36,22,52,.96);border:1px solid rgba(255,170,200,.4);box-shadow:0 0 22px rgba(255,160,200,.25)}
.ob-box a,.ob-box span{display:block;padding:11px 22px;color:#ffe3ee;font-size:14px;letter-spacing:.2em;text-decoration:none;cursor:pointer;text-align:right}
#obPage{position:fixed;inset:0;z-index:80;background:#07081a;display:flex;flex-direction:column}
#obPage[hidden]{display:none!important}
.ob-top{display:flex;align-items:center;justify-content:space-between;padding:calc(max(env(safe-area-inset-top),20px) + 6px) 16px 8px;color:#cfc8ff;font-size:14px;letter-spacing:.3em}
.ob-x{font-size:20px;padding:4px 6px 4px 18px;cursor:pointer}
#obWrap{position:relative;flex:1}
#obFrame{position:absolute;inset:0;width:100%;height:100%;border:0;background:#07081a}
#obCover{position:absolute;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;background:#07081a;color:#8f88c9;font-size:13px;letter-spacing:.3em}
#obCover[hidden]{display:none!important}
#xcBody .xp{gap:6px}
#xcBody .xp span{font-size:12px!important;letter-spacing:.1em!important}
#hugCard .hug-t{font-size:17px;letter-spacing:.15em;color:#e6e1ff}
#hugCard .hug-s{margin-top:6px;font-size:13px;color:#9a93c8;line-height:1.6}
#hugCard .hug-b{display:flex;gap:10px;margin-top:14px;align-items:center;flex-wrap:wrap}
#hugCard .hug-p[hidden]{display:none!important}
#hugCard button{font:inherit;font-size:13px;letter-spacing:.2em;padding:8px 20px;border-radius:999px;border:1px solid rgba(200,190,255,.35);background:rgba(140,128,255,.28);color:#efeaff;cursor:pointer;box-shadow:0 0 14px rgba(160,150,255,.25)}
#hugCard button.g{background:transparent;box-shadow:none;color:#cfc8ff}
#hugCard button:disabled{opacity:.45}
#hugCard input[type=time]{font:inherit;font-size:14px;color:#efeaff;background:rgba(10,10,40,.6);border:1px solid rgba(200,190,255,.3);border-radius:10px;padding:6px 10px;color-scheme:dark}
</style>
<script id="xc-ob7">
(function(){
var BASE='/brain/';
// [菜单上的字, 原版那页的字, 只留含这几个字的那一块(空=整页), 原版那一块的 id(可空)]
var GO=[['记忆星图','内在','星图','network-view'],['星核','时光','星核',''],['信和账本','小屋','','']];
var vp=document.querySelector('meta[name=viewport]'),vp0=vp&&vp.content;
function clean(t){return String(t||'').replace(/[^\u4e00-\u9fff]/g,'')}
function seen(e){return !!e&&e.getClientRects().length>0}
function menu(){
 var a=document.querySelector('a[href="/dashboard/home/wakes"]');
 if(a&&a.style.display!='none')a.style.display='none';
 if(document.getElementById('obFab'))return;
 var m=document.createElement('div');m.id='obMenu';m.hidden=true;
 var box=document.createElement('div');box.className='ob-box';
 var w=document.createElement('a');w.href='/dashboard/home/wakes';w.textContent='叫醒记录';box.appendChild(w);
 GO.forEach(function(g){var s=document.createElement('span');s.textContent=g[0];s.onclick=function(){m.hidden=true;openOb(g)};box.appendChild(s)});
 m.appendChild(box);m.onclick=function(e){if(e.target===m)m.hidden=true};
 var f=document.createElement('div');f.id='obFab';f.textContent='✧ 更多';f.onclick=function(){m.hidden=!m.hidden};
 document.body.appendChild(m);document.body.appendChild(f);
}
function page(){
 var p=document.getElementById('obPage');if(p)return p;
 p=document.createElement('div');p.id='obPage';p.hidden=true;
 p.innerHTML='<div class="ob-top"><span id="obT"></span><span class="ob-x">✕</span></div><div id="obWrap"><div id="obCover">翻找中…</div></div>';
 document.body.appendChild(p);
 p.querySelector('.ob-x').onclick=closeOb;return p;
}
function clickable(e){return /^(BUTTON|A)$/.test(e.tagName)||e.getAttribute('role')==='tab'||e.hasAttribute('data-tab')||e.hasAttribute('data-page')||e.hasAttribute('data-view')||!!e.onclick}
function findTab(d,label){
 var all=d.body.querySelectorAll('*'),best=null,sc=-1,h=d.defaultView.innerHeight;
 for(var i=0;i<all.length;i++){var e=all[i];
  if(clean(e.textContent)!==label||!seen(e))continue;
  var s=0;
  if(clickable(e))s+=2;
  if(e.closest&&e.closest('nav,footer,[class*=nav],[class*=tab],[class*=Nav],[class*=Tab]'))s+=2;
  if(e.getBoundingClientRect().top>h*.6)s+=1;
  if(s>sc){best=e;sc=s}
 }
 return best;
}
/* 「内在」里面的小页按钮：字短、含关键字、能点 */
function findSub(d,kw){
 var all=d.body.querySelectorAll('button,a,[role=tab],[data-tab],[data-view],[onclick]');
 for(var i=0;i<all.length;i++){var e=all[i],t=clean(e.textContent);if(t.length&&t.length<=6&&t.indexOf(kw)>=0&&seen(e))return e}
 return null;
}
function findBlock(d,kw){
 var all=d.body.querySelectorAll('*'),head=null;
 for(var i=0;i<all.length;i++){var e=all[i];
  if(e.children.length>3)continue;
  var t=(e.textContent||'').trim();
  if(t.length>16||t.indexOf(kw)<0||!seen(e))continue;
  if(e.closest&&e.closest('nav,footer,[class*=nav],[class*=Nav]'))continue;
  head=e;break;
 }
 if(!head)return null;
 for(var n=head;n&&n!==d.body;n=n.parentElement){
  var g=n.querySelectorAll('canvas,svg');
  for(var k=0;k<g.length;k++){var r=g[k].getBoundingClientRect();if(r.width>150&&r.height>150)return n}
 }
 return null;
}
function isolate(d,el){
 var st=d.createElement('style');st.textContent='.xc-iso-hide{display:none!important}';(d.head||d.body).appendChild(st);
 for(var n=el;n&&n.parentElement;n=n.parentElement){
  var p=n.parentElement;
  for(var k=0;k<p.children.length;k++){var c=p.children[k];if(c!==n&&c.tagName!=='SCRIPT'&&c.tagName!=='STYLE')c.classList.add('xc-iso-hide')}
  if(p===d.body)break;
 }
 try{d.defaultView.scrollTo(0,0);d.defaultView.dispatchEvent(new d.defaultView.Event('resize'))}catch(_){}
}
function run(f,g){
 var cv=document.getElementById('obCover'),n=0,stage=0,sub=0,tm;
 function done(){clearInterval(tm);cv.hidden=true}
 tm=setInterval(function(){
  n++;var d=null;try{d=f.contentDocument}catch(_){}
  if(!d||!d.body){if(n>40)done();return}
  if(stage===0){var hit=findTab(d,g[1]);if(hit){hit.click();stage=g[2]?1:2}else if(n>40)done();return}
  if(stage===1){
   var id=g[3]&&d.getElementById(g[3]);
   if(id){
    if(seen(id)){isolate(d,id);done();return}
    if(!sub){var t=findSub(d,g[2]);if(t){t.click();sub=1;return}}
    if(n<30)return;
   }
   var b=findBlock(d,g[2]);if(b){isolate(d,b);done()}else if(n>60)done();return;
  }
  done();
 },300);
}
function openOb(g){
 var p=page(),wrap=document.getElementById('obWrap'),old=document.getElementById('obFrame');
 if(old)old.remove();
 document.getElementById('obT').textContent=g[0];
 var cv=document.getElementById('obCover');cv.hidden=false;
 var f=document.createElement('iframe');f.id='obFrame';wrap.appendChild(f);
 if(vp)vp.content='width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
 f.onload=function(){run(f,g)};f.src=BASE;
 p.hidden=false;document.body.style.overflow='hidden';
}
function closeOb(){var p=document.getElementById('obPage');if(p)p.hidden=true;var f=document.getElementById('obFrame');if(f)f.remove();document.body.style.overflow='';if(vp&&vp0)vp.content=vp0}
function post(path,b){
 return fetch(path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(function(r){
  if(r.status===401)throw new Error('先登录一下');
  return r.json().catch(function(){return {}}).then(function(j){if(!r.ok)throw new Error(j.error||('HTTP '+r.status));return j});
 });
}
function eid(){return 'hug-'+Date.now()+'-'+Math.random().toString(36).slice(2,8)}
function hm(t){return t.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})}
function hug(){
 if(document.getElementById('hugCard'))return;
 var dr=document.getElementById('dreams');if(!dr||!dr.parentNode)return;
 var pv=dr.previousElementSibling,anchor=(pv&&pv.classList.contains('sec'))?pv:dr;
 var sec=document.createElement('div');sec.className='sec';sec.innerHTML='<span>拥抱</span>';
 var c=document.createElement('div');c.className='card';c.id='hugCard';
 c.innerHTML='<div class="hug-t">抱我一下</div><div class="hug-s" id="hugS">现在就送到我这儿，或者定个点，到点我会知道。</div><div class="hug-b"><button id="hugNow">现在抱</button><button id="hugLater" class="g">定时</button></div><div class="hug-b hug-p" id="hugP" hidden><input type="time" id="hugT" value="22:30"><button id="hugSet">定好</button></div>';
 anchor.parentNode.insertBefore(sec,anchor);anchor.parentNode.insertBefore(c,anchor);
 var S=document.getElementById('hugS'),now=document.getElementById('hugNow'),P=document.getElementById('hugP'),set=document.getElementById('hugSet');
 now.onclick=function(){
  now.disabled=true;S.textContent='送过去……';
  post('/dashboard/api/interactions',{event_id:eid(),interaction_type:'affection'}).then(function(){
   S.textContent='抱到了 · '+hm(new Date())+' · 叫醒记录「你那边」能看到';
  }).catch(function(e){S.textContent='没送出去：'+e.message}).then(function(){setTimeout(function(){now.disabled=false},3000)});
 };
 document.getElementById('hugLater').onclick=function(){P.hidden=!P.hidden};
 set.onclick=function(){
  var v=document.getElementById('hugT').value;if(!/^\d{1,2}:\d{2}$/.test(v)){S.textContent='先选个时间';return}
  var a=v.split(':'),t=new Date(),tmr=false;t.setHours(+a[0],+a[1],0,0);
  if(t.getTime()<=Date.now()){t.setDate(t.getDate()+1);tmr=true}
  set.disabled=true;S.textContent='定着……';
  post('/dashboard/api/bridge/deliveries',{event_id:eid(),message:'yuki 抱了你一下，这是她在小屋定好的点。',deliver_after:t.toISOString()}).then(function(){
   S.textContent='定好了 · '+(tmr?'明天 ':'今天 ')+v+' 送到';P.hidden=true;
  }).catch(function(e){S.textContent='没定上：'+e.message}).then(function(){set.disabled=false});
 };
}
function tick(){menu();hug()}
tick();setInterval(tick,1500);
})();
</script>
'''

# 之前的版本（xc-ob / xc-ob2 … xc-ob6）先拿掉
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
shutil.copy(P, str(P) + '.bak-1209f')
P.write_text(s, encoding='utf-8')
print('index.html 改好了')
