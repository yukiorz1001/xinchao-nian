#!/usr/bin/env python3
# 沉渊 12-09 b：切换丝滑 + iOS 液态玻璃。
#   1. 「主要 / 全部」改成玻璃分段按钮，原地切换：星系淡出、重画、淡入，不再 location.reload 整页黑屏
#      转速跟着模式慢慢加减；每分钟刷新数据时装饰星点留住，不闪
#   2. 情绪起伏的范围按钮：玻璃底槽 + 滑块跟着滑
#   3. 子页（脉、情绪详情）用 iOS 的缓动曲线滑进滑出；底部弹层从下面升起来；菜单弹出
#   4. 返回、拥抱、展开等按钮换成玻璃，按下去会缩一下
# 只在 </body> 前面加一块，不改原来的代码。跑过一次再跑会先拿掉旧的。备份 index.html.bak-1209g。
import pathlib, re, shutil, sys

P = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'home' / 'index.html'
s = P.read_text(encoding='utf-8')
if 'id="nowBtn"' not in s:
    sys.exit('index.html 里找不到「主要」那个按钮，什么都没改')

BLOCK = r'''
<style id="xc-glass-css">
:root{--ease:cubic-bezier(.32,.72,0,1)}
#nowBtn{display:flex!important;align-items:center;padding:3px!important;border-radius:999px!important;border:1px solid rgba(255,255,255,.22)!important;background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,.05))!important;-webkit-backdrop-filter:blur(18px) saturate(180%);backdrop-filter:blur(18px) saturate(180%);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),inset 0 -1px 0 rgba(255,255,255,.06),0 8px 24px rgba(0,0,0,.35)!important;letter-spacing:0!important}
#nowBtn span{position:relative;z-index:1;width:4.4em;text-align:center;padding:6px 0;font-size:12px;letter-spacing:.2em;text-indent:.2em;color:rgba(235,232,247,.55)}
#nowBtn span.on{color:#fff}
#nowBtn .th{position:absolute;top:3px;bottom:3px;left:3px;width:calc(50% - 3px);border-radius:999px;background:linear-gradient(180deg,rgba(255,255,255,.34),rgba(255,255,255,.12));box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 2px 10px rgba(0,0,0,.25);transition:transform .45s var(--ease)}
#nowBtn.r .th{transform:translateX(100%)}
#orbit{transition:opacity .26s var(--ease),transform .45s var(--ease);transform-origin:50% 45%}
#orbit.xg-out{opacity:0;transform:scale(.94)}
.ranges{position:relative;padding:3px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:inset 0 1px 0 rgba(255,255,255,.18)}
.ranges button{position:relative;z-index:1}
.ranges button.on{background:transparent!important;border-color:transparent!important}
.ranges .rth{position:absolute;top:3px;bottom:3px;left:0;border-radius:999px;background:linear-gradient(180deg,rgba(255,255,255,.28),rgba(255,255,255,.1));box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 2px 8px rgba(0,0,0,.25);transition:transform .45s var(--ease),width .45s var(--ease)}
.xt-rg button.on,#hugCard button,form button,.xt-more,.xt-exp{background:linear-gradient(180deg,rgba(255,255,255,.2),rgba(255,255,255,.06))!important;border:1px solid rgba(255,255,255,.22)!important;-webkit-backdrop-filter:blur(18px) saturate(180%);backdrop-filter:blur(18px) saturate(180%);box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 6px 18px rgba(0,0,0,.3)!important;color:#fff!important}
#hugCard button.g{background:rgba(255,255,255,.04)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.2)!important}
.pp-back,.xt-back{display:inline-flex;align-items:center;padding:8px 16px!important;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:inset 0 1px 0 rgba(255,255,255,.3)}
#obFab{-webkit-backdrop-filter:blur(14px) saturate(180%);backdrop-filter:blur(14px) saturate(180%);box-shadow:inset 0 1px 0 rgba(255,255,255,.65),inset 0 -1px 0 rgba(0,0,0,.08),0 0 18px rgba(255,170,200,.5),0 4px 14px rgba(0,0,0,.45)!important}
.ob-box{-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);background:rgba(36,22,52,.72)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 12px 30px rgba(0,0,0,.45)!important}
#nowBtn span,.ranges button,.xt-rg button,#hugCard button,form button,.xt-more,.xt-exp,.pp-back,.xt-back,#obFab,.ob-box a,.ob-box span,.corner,.golink,.dream,.ob-x{transition:transform .25s var(--ease),opacity .25s var(--ease),color .35s var(--ease)}
#nowBtn span:active,.ranges button:active,.xt-rg button:active,#hugCard button:active,form button:active,.xt-more:active,.xt-exp:active,.pp-back:active,.xt-back:active,#obFab:active,.ob-box a:active,.ob-box span:active,.corner:active,.golink:active,.dream:active,.ob-x:active{transform:scale(.94);opacity:.75}
#pulsePage,#xtPage{transition:transform .5s var(--ease)!important;will-change:transform}
#sheet:not([hidden]){animation:xgFade .3s var(--ease)}
#sheet:not([hidden]) .sheet-in{animation:xgUp .45s var(--ease)}
#obMenu:not([hidden]){animation:xgFade .25s var(--ease)}
#obMenu:not([hidden]) .ob-box{animation:xgPop .32s var(--ease);transform-origin:100% 100%}
#obPage:not([hidden]){animation:xgFade .3s var(--ease)}
@keyframes xgFade{from{opacity:0}}
@keyframes xgUp{from{transform:translateY(100%)}}
@keyframes xgPop{from{opacity:0;transform:scale(.85)}}
</style>
<script id="xc-glass">
(function(){
function mode(){return localStorage.xc_now==1?1:0}
/* 星系重画时把装饰星点留住，不闪 */
if(typeof buildOrbit=='function'){var _bo=buildOrbit;buildOrbit=function(){var dc=document.getElementById('deco');_bo.apply(this,arguments);var o=document.getElementById('orbit');if(dc&&o&&!document.getElementById('deco')){var sun=o.querySelector('[fill="url(#sun)"]');if(sun)sun.parentNode.insertBefore(dc,sun);else o.appendChild(dc)}}}
/* 主要/全部：玻璃分段，原地换，不刷新整页 */
function paint(b){b=b||document.getElementById('nowBtn');if(!b)return;var m=mode();b.classList.toggle('r',!m);b.querySelectorAll('span').forEach(function(s){s.classList.toggle('on',+s.getAttribute('data-m')===m)})}
var busy=false;
function sw(m){
 if(busy)return;busy=true;
 localStorage.xc_now=m;paint();
 var o=document.getElementById('orbit');if(!o){busy=false;return}
 o.classList.add('xg-out');
 setTimeout(function(){
  try{if(typeof snap!='undefined'&&snap){buildOrbit();placeOrbit()}}catch(_){}
  requestAnimationFrame(function(){o.classList.remove('xg-out');setTimeout(function(){busy=false},400)});
 },260);
}
function seg(){
 var b=document.getElementById('nowBtn');if(!b||b.getAttribute('data-seg'))return;
 b.setAttribute('data-seg','1');b.removeAttribute('onclick');b.onclick=null;
 b.innerHTML='<i class="th"></i><span data-m="1">主要</span><span data-m="0">全部</span>';
 paint(b);
 b.addEventListener('click',function(ev){ev.stopPropagation();var s=ev.target.closest?ev.target.closest('span'):null;var m=s?+s.getAttribute('data-m'):1-mode();if(m!==mode())sw(m)});
}
/* 转速跟着模式慢慢加减 */
var ex=0;
function spin(){
 requestAnimationFrame(spin);
 if(typeof orbitPhi=='undefined'||typeof ORBIT_SPIN=='undefined')return;
 var want=(mode()?.0042:.0017)-ORBIT_SPIN;
 ex+=(want-ex)*.03;
 if(!orbitDrag&&performance.now()-orbitIdle>3000)orbitPhi+=ex;
}
requestAnimationFrame(spin);
/* 情绪起伏的范围：玻璃滑块跟着滑 */
var lastR=null;
if(typeof renderRanges=='function'){var _rr=renderRanges;renderRanges=function(){_rr.apply(this,arguments);try{
 var box=document.getElementById('ranges'),on=box&&box.querySelector('button.on');if(!on||!on.offsetWidth)return;
 var th=document.createElement('i');th.className='rth';box.insertBefore(th,box.firstChild);
 var L=on.offsetLeft,W=on.offsetWidth;
 if(lastR){th.style.transition='none';th.style.transform='translateX('+lastR[0]+'px)';th.style.width=lastR[1]+'px';void th.offsetWidth;th.style.transition=''}
 th.style.transform='translateX('+L+'px)';th.style.width=W+'px';lastR=[L,W];
}catch(_){}}}
document.addEventListener('touchstart',function(){},{passive:true});
seg();setInterval(seg,1500);
})();
</script>
'''

old = re.compile(r'\n?<style id="xc-glass-css">.*?<script id="xc-glass">.*?</script>\n?', re.S)
s, n = old.subn('\n', s)
if n:
    print('之前那版玻璃拿掉了')
i = s.rfind('</body>')
if i < 0:
    sys.exit('找不到 </body>，什么都没改')
shutil.copy(P, str(P) + '.bak-1209g')
P.write_text(s[:i] + BLOCK + '\n' + s[i:], encoding='utf-8')
print('玻璃按钮和切换动画装好了')
