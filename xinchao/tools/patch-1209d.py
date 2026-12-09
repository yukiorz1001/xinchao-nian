#!/usr/bin/env python3
# 沉渊 12-09 d：
#   1. 此刻页「全部」模式：星星上的字一路贴着星星走。原来过中线就从右边翻到左边、到后半圈就从下面跳到上面，
#      现在字沿着「中心 -> 星星」的方向贴在星星外侧，位置每帧连续变，一圈下来每帧最多挪 0.35 像素
#   2. 情绪详情页加「统计」：每种情绪出现几次、占多少、平均愉悦、最近一次；可切「这段时间」（跟着起伏的范围）/「全部」
# 只在 </body> 前加一块，不改原来的代码。再跑会先拿掉旧的。备份 index.html.bak-1209h。
import pathlib, re, shutil, sys

P = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'home' / 'index.html'
s = P.read_text(encoding='utf-8')
if 'function placeOrbit' not in s or 'function draw()' not in s:
    sys.exit('index.html 里找不到星系或情绪详情页的代码，什么都没改')

BLOCK = r'''
<style id="xc-stat-css">
#orbit text{transition:none}
.xs-box{margin:4px 0 18px;padding:14px 14px 6px;border-radius:22px;background:linear-gradient(180deg,rgba(255,255,255,.10),rgba(255,255,255,.035));border:1px solid rgba(255,255,255,.14);-webkit-backdrop-filter:blur(20px) saturate(170%);backdrop-filter:blur(20px) saturate(170%);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 10px 30px rgba(0,0,0,.3)}
.xs-box .xt-sec{margin-top:0!important}
.xs-head{font-size:12px;color:#9b98bd;margin:6px 0 12px;letter-spacing:.05em}
.xs-row{display:grid;grid-template-columns:4.2em 1fr auto;column-gap:10px;row-gap:3px;align-items:center;padding:9px 0;border-top:1px solid rgba(255,255,255,.06)}
.xs-row:first-of-type{border-top:0}
.xs-w{font-size:14px;color:#efeaff;letter-spacing:.1em}
.xs-bar{height:6px;border-radius:999px;background:rgba(255,255,255,.07);overflow:hidden}
.xs-bar i{display:block;height:100%;border-radius:999px;transition:width .5s cubic-bezier(.32,.72,0,1)}
.xs-n{font-size:13px;color:#fff;font-variant-numeric:tabular-nums}
.xs-sub{grid-column:2/4;font-size:11px;color:#7f7ca3}
.xs-empty{font-size:13px;color:#7f7ca3;padding:14px 0 10px}
</style>
<script id="xc-stat">
(function(){
if(typeof placeOrbit!='function'||typeof orbitNodes=='undefined')return;
var CX=180,CY=125;
/* 星星上的字：沿着从中心指向星星的方向贴在外侧，位置连续变，不再左右翻边、上下跳 */
placeOrbit=function(){
 var tilt=-15*Math.PI/180,c=Math.cos(tilt),s=Math.sin(tilt);
 for(var i=0;i<orbitNodes.length;i++){var o=orbitNodes[i];
  var R=RINGS[o.ring],a=o.base+orbitPhi*(o.dust?(o.ring?.8:1.2):1),x=R[0]*o.j*Math.cos(a),y=R[1]*o.j*Math.sin(a);
  var X=CX+x*c-y*s,Y=CY+x*s+y*c;
  if(o.dust){o.node.setAttribute('cx',X.toFixed(1));o.node.setAttribute('cy',Y.toFixed(1));continue}
  o.node.setAttribute('transform','translate('+X.toFixed(1)+' '+Y.toFixed(1)+')');
  if(!o.xa){o.t.setAttribute('text-anchor','middle');o.xa=1;o.fs=+o.t.getAttribute('font-size')||15}
  if(!o.xw){try{o.xw=o.t.getComputedTextLength()}catch(_){o.xw=0}}
  var dx=X-CX,dy=Y-CY,L=Math.sqrt(dx*dx+dy*dy)||1,ux=dx/L,uy=dy/L,w=o.xw||60;
  o.t.setAttribute('x',(ux*(w/2+12)).toFixed(1));
  o.t.setAttribute('y',(uy*o.fs*.95+o.fs*.35).toFixed(1));
  o.node.style.opacity=(.78+.22*(Math.sin(a)+1)/2).toFixed(3);
 }
};
/* 情绪详情页：统计 */
var SM=0,HRS={'8h':8,'24h':24,'3 天':72,'一周':168};
var COL={pink:'#f4a7c8',red:'#ff8a8a',grey:'#a7adbd',warm:'#ffcf8a','':'#c7a6ff'};
function E(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function words(){
 var e=(typeof snap!='undefined'&&snap&&snap.emotion)||{};
 var marks=(e.marksWeek||e.marks||[]).map(function(m){return{t:Date.parse(m.lastAt||m.at),w:m.word||''}}).filter(function(m){return isFinite(m.t)&&m.w});
 return (e.journal||[]).filter(function(s){return isFinite(Date.parse(s.at))}).map(function(s){
  var t=Date.parse(s.at),best=null,bd=18e4;
  marks.forEach(function(m){var d=Math.abs(m.t-t);if(d<bd){bd=d;best=m}});
  var w=(best&&best.w)||s.label||s.shown||(typeof TYPE_WORD!='undefined'&&TYPE_WORD[s.cause])||'';
  return{t:t,w:w,v:isFinite(Number(s.valence))?Number(s.valence):null};
 }).filter(function(x){return x.w}).sort(function(a,b){return a.t-b.t});
}
function hours(pg){var b=pg.querySelector('.xt-rg button.on[data-i]');return(b&&HRS[b.textContent.trim()])||24}
function html(pg){
 var all=words(),now=Date.now(),list=SM?all:all.filter(function(x){return x.t>=now-hours(pg)*36e5});
 var m={};
 list.forEach(function(x){var k=x.w;if(!m[k])m[k]={w:k,n:0,last:0,vs:0,vn:0};var q=m[k];q.n++;if(x.t>q.last)q.last=x.t;if(x.v!=null){q.vs+=x.v;q.vn++}});
 var arr=Object.keys(m).map(function(k){return m[k]}).sort(function(a,b){return b.n-a.n||b.last-a.last});
 var tot=list.length,max=arr.length?arr[0].n:1;
 var h='<div class="xt-sec"><span>统计</span><div class="xt-rg"><button data-s="0"'+(SM?'':' class="on"')+'>这段时间</button><button data-s="1"'+(SM?' class="on"':'')+'>全部</button></div></div>';
 if(!tot)return h+'<div class="xs-empty">'+(SM?'还没有记录':'这段时间没有记录')+'</div>';
 h+='<div class="xs-head">'+(SM?'从 '+E(md(all[0].t))+' 起 · ':'跟着上面的范围 · ')+'一共 '+tot+' 次 · '+arr.length+' 种 · 最多是「'+E(arr[0].w)+'」</div>';
 h+=arr.map(function(q){
  var col=COL[typeof toneOf=='function'?toneOf(q.w):'']||COL[''],p=Math.round(q.n/tot*100);
  return '<div class="xs-row"><span class="xs-w">'+E(q.w)+'</span><span class="xs-bar"><i style="width:'+Math.max(4,q.n/max*100).toFixed(1)+'%;background:'+col+';box-shadow:0 0 8px '+col+'"></i></span><span class="xs-n">'+q.n+' 次</span><span class="xs-sub">占 '+p+'%'+(q.vn?' · 平均愉悦 '+Math.round(q.vs/q.vn*100):'')+' · 最近 '+E(ago(q.last))+'</span></div>';
 }).join('');
 return h;
}
function fill(d,pg){d.innerHTML=html(pg);d.querySelectorAll('button[data-s]').forEach(function(b){b.onclick=function(ev){ev.stopPropagation();SM=+b.getAttribute('data-s');fill(d,pg)}})}
function put(pg){
 if(pg.querySelector('#xsBox'))return;
 var s=pg.querySelector('.xt-sum');if(!s)return;
 var want=pg.xsLast;
 var d=document.createElement('div');d.id='xsBox';d.className='xs-box';
 try{fill(d,pg)}catch(_){return}
 s.parentNode.insertBefore(d,s.nextSibling);
 if(want!=null&&pg.classList.contains('on'))pg.scrollTop=want;
}
function hook(){
 var pg=document.getElementById('xtPage');if(!pg||pg.xsHooked)return;pg.xsHooked=1;
 pg.addEventListener('scroll',function(){pg.xsLast=pg.scrollTop},{passive:true});
 new MutationObserver(function(){put(pg)}).observe(pg,{childList:true});
 put(pg);
}
hook();setInterval(hook,1000);
})();
</script>
'''

old = re.compile(r'\n?<style id="xc-stat-css">.*?<script id="xc-stat">.*?</script>\n?', re.S)
s, n = old.subn('\n', s)
if n:
    print('之前那版拿掉了')
i = s.rfind('</body>')
if i < 0:
    sys.exit('找不到 </body>，什么都没改')
shutil.copy(P, str(P) + '.bak-1209h')
P.write_text(s[:i] + BLOCK + '\n' + s[i:], encoding='utf-8')
print('星星的字和情绪统计装好了')
