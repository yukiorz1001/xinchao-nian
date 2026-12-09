#!/usr/bin/env python3
# 沉渊 12-09 e：要在 patch-1209 和 patch-1209d 之后跑。
#   1. 情绪详情页的统计加「此刻」，默认就是它：每一股驱力现在多少、在涌在涨还是在落，愉悦、唤醒、心跳
#      「这段时间」「全部」还在，点过去就是各情绪出现几次
#   2. ✧ 菜单进原版：原版没登录时停下来让你登录（不再把登录框一起藏掉），登完接着找星图
# 每处都要刚好一处才动。备份 index.html.bak-1209i。
import pathlib, shutil, sys

P = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'home' / 'index.html'
s = P.read_text(encoding='utf-8')
if '/*xc-e1*/' in s:
    print('index.html 已经是这版，跳过')
    sys.exit(0)

NOW = r'''function nowHtml(){
 var sn=(typeof snap!='undefined'&&snap)||{},e=sn.emotion||{},v=sn.vitals||{};
 function Q(x){x=Number(x);return isFinite(x)?Math.round(x*100):null}
 function row(w,p,n,sub,col){return '<div class="xs-row"><span class="xs-w">'+E(w)+'</span><span class="xs-bar"><i style="width:'+Math.max(3,Math.min(100,p||0)).toFixed(1)+'%;background:'+col+';box-shadow:0 0 8px '+col+'"></i></span><span class="xs-n">'+E(n)+'</span>'+(sub?'<span class="xs-sub">'+E(sub)+'</span>':'')+'</div>'}
 var TC={'涌':'#ff9ec7','涨':'#ffcf8a','平':'#c7a6ff','落':'#8fb8ff','静':'#7f8bb0'};
 var h='<div class="xt-sec"><span>统计</span><div class="xt-rg"><button data-s="-1" class="on">此刻</button><button data-s="0">这段时间</button><button data-s="1">全部</button></div></div>';
 var va=Q(e.valence),ar=Q(e.arousal);
 h+='<div class="xs-head">现在是「'+E(e.shown||e.label||'—')+'」'+(e.secondary?' · 底下「'+E(e.secondary)+'」':'')+'</div>';
 if(va!=null)h+=row('愉悦',va,va,'',COL.warm);
 if(ar!=null)h+=row('唤醒',ar,ar,'',COL.pink);
 if(v.hr)h+=row('心跳',(v.hr-50)/90*100,v.hr+' 次/分','',COL.red);
 var ds=(Array.isArray(sn.drives)?sn.drives:[]).slice().sort(function(a,b){return (b.value||0)-(a.value||0)});
 if(ds.length)h+='<div class="xs-head" style="margin-top:16px">每一股现在多满 · 后面是在涌、在涨还是在落</div>';
 ds.forEach(function(d){
  var p=d.percent!=null?d.percent:Q(d.value),t=d.trend||'';
  var sub=[t,d.sub||'',d.satiety?'刚被满足，先不涨':''].filter(Boolean).join(' · ');
  h+=row(d.short||d.label||d.key,p,(p==null?'—':p+'%'),sub,TC[t]||COL['']);
 });
 if(!ds.length&&va==null)h+='<div class="xs-empty">还没拿到数据</div>';
 return h;
}
'''

REPL = [
    ('var SM=0,HRS=', '/*xc-e1*/var SM=-1,HRS='),
    ('function html(pg){\n var all=words()', NOW + 'function html(pg){\n if(SM<0)return nowHtml();\n var all=words()'),
    ('<span>统计</span><div class="xt-rg"><button data-s="0"', '<span>统计</span><div class="xt-rg"><button data-s="-1">此刻</button><button data-s="0"'),
    ("if(!d||!d.body){if(n>40)done();return}",
     "if(!d||!d.body){if(n>40)done();return}\n  var ao=d.getElementById('auth-overlay');if(ao&&d.defaultView.getComputedStyle(ao).display!='none'){cv.hidden=true;n=0;return}"),
]
for a, b in REPL:
    n = s.count(a)
    if n != 1:
        sys.exit(f'找「{a[:30]}」命中 {n} 处，什么都没改（先跑 patch-1209 和 patch-1209d）')
    s = s.replace(a, b)
shutil.copy(P, str(P) + '.bak-1209i')
P.write_text(s, encoding='utf-8')
print('此刻统计和原版登录装好了')
