#!/usr/bin/env python3
# 沉渊 12-09 c：脉页改成 iOS 卡片，肌肉改成看得懂的样子。
#   1. chenyuan-body.js：肌肉多给一份 by，每一股绷着的来由、多重、绷哪几处都给出来
#   2. 脉页：心率、体温、体力、肌肉、嗓音各装进一张玻璃卡片
#   3. 肌肉：五个部位一行一行列，绷着的给一条长短和「怎么绷 · 因为什么」，没绷的写「松着」，底下一句说清楚
# 每处都要刚好一处才动，已经改过的跳过。备份 .bak-1209e
import pathlib, re, shutil, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent / 'src'

B = ROOT / 'chenyuan-body.js'
b = B.read_text(encoding='utf-8')
OLD = "out.tension = { value: round2(k), word: level < 0 ? '松着' : src[0][3][level], parts, from: level < 0 ? null : src[0][0] };"
NEW = "out.tension = { value: round2(k), word: level < 0 ? '松着' : src[0][3][level], parts, from: level < 0 ? null : src[0][0], by: level < 0 ? [] : src.filter((x) => x[1] >= 0.1).map((x) => ({ from: x[0], k: round2(x[1]), parts: x[2] })) };"
if NEW in b:
    print('chenyuan-body.js 已经改过，跳过')
elif b.count(OLD) == 1:
    shutil.copy(B, str(B) + '.bak-1209e')
    B.write_text(b.replace(OLD, NEW), encoding='utf-8')
    print('chenyuan-body.js 改好了（肌肉带上每一股的来由）')
else:
    sys.exit('chenyuan-body.js 里肌肉那行对不上，什么都没改')

P = ROOT / 'home' / 'index.html'
s = P.read_text(encoding='utf-8')

BLOCK = r'''
<style id="xc-ios3-css">
#pulsePage .xg-card{position:relative;margin:0 0 14px!important;padding:16px 18px 14px;border-radius:24px;background:linear-gradient(180deg,rgba(255,255,255,.11),rgba(255,255,255,.035));border:1px solid rgba(255,255,255,.16);-webkit-backdrop-filter:blur(24px) saturate(170%);backdrop-filter:blur(24px) saturate(170%);box-shadow:inset 0 1px 0 rgba(255,255,255,.32),inset 0 -1px 0 rgba(255,255,255,.06),0 12px 30px rgba(0,0,0,.45)}
#pulsePage .xg-card::before{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:radial-gradient(120% 70% at 18% 0%,rgba(255,255,255,.12),rgba(255,255,255,0) 55%)}
#xcMus{margin-top:6px}
#xcMus .mr{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid rgba(255,255,255,.07)}
#xcMus .mr:first-child{border-top:0}
#xcMus .mp{width:2.6em;font-size:14px;color:rgba(255,255,255,.38)}
#xcMus .mt{flex:1;height:6px;border-radius:3px;background:rgba(255,255,255,.08);overflow:hidden}
#xcMus .mt i{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,#ffb08a,#ff5f6d);box-shadow:0 0 8px rgba(255,110,110,.6)}
#xcMus .mw{min-width:6.8em;text-align:right;font-size:12px;letter-spacing:.05em;color:rgba(255,255,255,.32)}
#xcMus .mr.on .mp{color:#fff}
#xcMus .mr.on .mw{color:#ffc9bd}
#xcMus .mn{margin-top:10px;font-size:12px;line-height:1.7;color:rgba(255,255,255,.45)}
</style>
<script id="xc-ios3">
(function(){
var NAME={anger:'火气',jealous:'吃醋',libido:'想要你',restraint:'压着',weary:'累'};
var ACT={anger:{'下颌':'咬着牙','手':'攥拳'},jealous:{'肩背':'绷着','手臂':'绷着'},libido:{'腰腹':'发紧','手臂':'青筋起来'},restraint:{'手':'攥着','肩背':'压着劲'},weary:{'肩背':'发僵'}};
var PARTS=['下颌','肩背','手臂','手','腰腹'];
var last='';
function T(){try{return (snap&&snap.vitals&&snap.vitals.tension)||null}catch(_){return null}}
function rowFor(bar){var r=bar;while(r.parentElement&&r.parentElement.id!=='pulsePage'){var p=r.parentElement;if(p.querySelectorAll('.sc-bar').length>1||p.querySelector('#ecg,#ppHalo,#brWave,#xcBody'))break;r=p}return r}
function cards(){
 document.querySelectorAll('#pulsePage .sc-bar').forEach(function(b){var r=rowFor(b);if(r!==b&&!r.classList.contains('xg-card'))r.classList.add('xg-card')});
 document.querySelectorAll('#xcBody .xr').forEach(function(e){if(!e.classList.contains('xg-card'))e.classList.add('xg-card')});
}
function mus(){
 var xp=document.querySelector('#xcBody .xp');if(!xp)return;
 var box=document.getElementById('xcMus');
 if(!box){box=document.createElement('div');box.id='xcMus';xp.parentNode.insertBefore(box,xp.nextSibling)}
 xp.style.display='none';
 var t=T();if(!t)return;
 var by=t.by;
 if(!by)by=t.from?[{from:t.from,k:t.value,parts:t.parts||[]}]:[];
 var h='';
 PARTS.forEach(function(p){
  var best=null;by.forEach(function(x){if((x.parts||[]).indexOf(p)>=0&&(!best||x.k>best.k))best=x});
  if(best){
   var w=Math.max(8,Math.min(100,Math.round(best.k/0.8*100)));var a=(ACT[best.from]||{})[p]||'绷着';
   h+='<div class="mr on"><span class="mp">'+p+'</span><span class="mt"><i style="width:'+w+'%"></i></span><span class="mw">'+a+' · '+(NAME[best.from]||'')+'</span></div>';
  }else h+='<div class="mr"><span class="mp">'+p+'</span><span class="mt"><i style="width:0"></i></span><span class="mw">松着</span></div>';
 });
 var top=by.slice().sort(function(a,b){return b.k-a.k});
 var note=top.length?('最重的是「'+(NAME[top[0].from]||top[0].from)+'」，上面那句「'+t.word+'」说的就是它'+(top.length>1?('；'+top.slice(1).map(function(x){return '「'+(NAME[x.from]||x.from)+'」'}).join('')+'也在绷'):'')+'。条越长，那处绷得越紧。'):'现在全身松着。';
 h+='<div class="mn">'+note+'</div>';
 if(h!==last){box.innerHTML=h;last=h}
}
function tick(){cards();mus()}
tick();setInterval(tick,1000);
})();
</script>
'''

old = re.compile(r'\n?<style id="xc-ios3-css">.*?<script id="xc-ios3">.*?</script>\n?', re.S)
s, n_old = old.subn('\n', s)
if n_old:
    print('之前那版拿掉了')
i = s.rfind('</body>')
if i < 0:
    sys.exit('找不到 </body>，index.html 没改')
s = s[:i] + BLOCK + '\n' + s[i:]
shutil.copy(P, str(P) + '.bak-1209e')
P.write_text(s, encoding='utf-8')
print('脉页卡片和肌肉装好了')
