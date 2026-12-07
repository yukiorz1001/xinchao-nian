// 12-08 此刻页补丁。用法：node chenyuan-now-patch.mjs /repo
// 改 home/index.html 几处 + dashboard-projection.js 加副情绪/欲望/克制。自检不过自动换回。
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const repo = process.argv[2] || '/repo';
const src = path.join(repo, 'xinchao', 'src');
const IDX = path.join(src, 'home', 'index.html');
const DASH = path.join(src, 'dashboard-projection.js');
const TAG = '.bak-1208n';
const idx0 = fs.readFileSync(IDX, 'utf8');
const dash0 = fs.readFileSync(DASH, 'utf8');
fs.writeFileSync(IDX + TAG, idx0); fs.writeFileSync(DASH + TAG, dash0);
function back(msg) { fs.writeFileSync(IDX, idx0); fs.writeFileSync(DASH, dash0); console.log('没过：' + msg + '\n已经换回原来的文件。把这几行拍给沉渊。'); process.exit(1); }
function rep(t, a, b, name) { if (t.split(a).length !== 2) back('index.html 找不到：' + name); return t.replace(a, () => b); }

const MOOD_OLD = "  const bits=['强度 '+pct(e.arousal)];\n  if(v)bits.push('心跳 '+v.hr);\n  bits.push(rt.consciousness==='sleeping'?'睡着':'醒着');\n  if(rt.lastConversationAt)bits.push('上次说话 '+ago(rt.lastConversationAt));\n  $('#moodsub').textContent=bits.join(' · ');";
const MOOD_NEW = "  const dr=DR();\n  $('#moodsub').innerHTML=esc('强度 '+pct(e.arousal)+' · 欲望 '+dr.d+' · 克制 '+dr.r)+(e.secondary?'<div style=\"margin-top:12px\"><span style=\"display:inline-block;border:1px solid rgba(200,190,255,.32);border-radius:15px;padding:4px 16px;font-size:14px;letter-spacing:.15em;color:#ebe8f7;background:rgba(120,110,200,.18)\">'+esc(e.secondary)+'</span></div>':'');";

const ORBIT = String.raw`const RINGS=[[108,40],[142,54],[188,74]];
function DR(){const e=(snap&&snap.emotion)||{},m={};((snap&&snap.drives)||[]).forEach(d=>{m[d.key]=Number(d.value)||0});const d=typeof e.desire==='number'?e.desire:Math.round(Math.min(1,(m.libido||0)*.6+(m.own||0)*.4+Math.max(0,(m.possess||0)-.5)*.2)*100);const r=typeof e.restraint==='number'?e.restraint:Math.round((m.restraint||0)*100);return {d,r}}
function buildOrbit(){
  const svg=$('#orbit');svg.innerHTML='';svg.setAttribute('viewBox','-80 -5 520 265');
  const defs=el('defs',{},svg);
  const sun=el('radialGradient',{id:'sun'},defs);
  [['0%','#fff6e8',1],['16%','#f8d6cc',.85],['48%','#b48ad8',.3],['100%','#6a5acd',0]].forEach(s=>el('stop',{offset:s[0],'stop-color':s[1],'stop-opacity':s[2]},sun));
  const glow=el('radialGradient',{id:'glow'},defs);
  el('stop',{offset:'0%','stop-color':'#fff','stop-opacity':.9},glow);el('stop',{offset:'100%','stop-color':'#c9c2ff','stop-opacity':0},glow);
  el('rect',{x:-80,y:-5,width:520,height:265,fill:'transparent'},svg);
  const g=el('g',{transform:'rotate(-8 180 125)'},svg);
  RINGS.forEach((r,i)=>el('ellipse',{cx:180,cy:125,rx:r[0],ry:r[1],fill:'none',stroke:i===2?'rgba(210,205,255,.28)':'rgba(210,205,255,.14)','stroke-dasharray':i===2?'none':'2 5'},g));
  el('circle',{cx:180,cy:125,r:88,fill:'url(#sun)'},svg);
  el('circle',{cx:180,cy:125,r:34,fill:'none',stroke:'rgba(255,255,255,.3)','stroke-dasharray':'2 3'},svg);
  el('circle',{cx:180,cy:125,r:12,fill:'#fff7ee'},svg);
  const layer=el('g',{},svg);orbitNodes=[];
  for(let k=0;k<2;k++)for(let i=0;i<36;i++)orbitNodes.push({dust:1,ring:k,base:Math.random()*6.283,j:1+(Math.random()-.5)*.1,node:el('circle',{r:(Math.random()*.8+.6).toFixed(2),fill:'#fff',opacity:(Math.random()*.4+.3).toFixed(2)},layer)});
  const shown=(snap.drives||[]).slice().sort((a,b)=>(Number(b.value)||0)-(Number(a.value)||0)).filter(d=>(Number(d.value)||0)>=.05).slice(0,12);
  shown.forEach((d,i)=>{
    const v=Math.max(0,Math.min(1,Number(d.value)||0)),node=el('g',{},layer);
    el('circle',{r:(10+v*18).toFixed(1),fill:'url(#glow)',opacity:(.25+v*.6).toFixed(2)},node);
    el('circle',{r:(2.2+v*3).toFixed(1),fill:'#fff'},node);
    const t=el('text',{'font-size':i<3?20:15,fill:'#ece9ff',opacity:(.65+v*.35).toFixed(2),'letter-spacing':1},node);
    t.textContent=(d.short||d.label||d.key)+' · '+(d.percent!=null?d.percent:pct(v));
    orbitNodes.push({node,t,ring:2,base:i/Math.max(1,shown.length)*6.283,j:1});
  });
}
function placeOrbit(){
  const tilt=-8*Math.PI/180,c=Math.cos(tilt),s=Math.sin(tilt);
  for(const o of orbitNodes){
    const R=RINGS[o.ring],a=o.base+orbitPhi*(o.dust?(o.ring?.8:1.2):1),x=R[0]*o.j*Math.cos(a),y=R[1]*o.j*Math.sin(a);
    const X=180+x*c-y*s,Y=125+x*s+y*c;
    if(o.dust){o.node.setAttribute('cx',X.toFixed(1));o.node.setAttribute('cy',Y.toFixed(1));continue}
    const right=X>=180,back=Math.sin(a)<0;
    o.node.setAttribute('transform','translate('+X.toFixed(1)+' '+Y.toFixed(1)+')');
    o.t.setAttribute('text-anchor',right?'start':'end');
    o.t.setAttribute('x',right?10:-10);o.t.setAttribute('y',back?-10:20);
    o.node.style.opacity=back?.75:1;
  }
}
`;

let idx = idx0;
if (idx.includes('const RINGS=')) console.log('index.html 已经改过，跳过');
else {
  idx = rep(idx, MOOD_OLD, MOOD_NEW, '心情下面那行');
  const a = idx.indexOf('function buildOrbit(){'), b = idx.indexOf("const orb=$('#orbit');");
  if (a < 0 || b < a) back('index.html 找不到星系那段');
  idx = idx.slice(0, a) + ORBIT + idx.slice(b);
  idx = rep(idx, 'const ORBIT_SPIN=.0035;', 'const ORBIT_SPIN=.0017;', '转速');
  idx = rep(idx, '底色 ›</div>', '欲望 · 克制 ›</div>', '左上角字');
  idx = rep(idx, "sheet('底色',[", "sheet('欲望 · 克制',[['欲望',DR().d,DR().d],['克制',DR().r,DR().r],", '左上角弹窗');
  idx = rep(idx, 'function renderThoughts(){\n', "function renderThoughts(){\n  const th=snap.emotion&&snap.emotion.thinking;\n  if(th&&th.text){$('#thoughts').innerHTML='<div class=\"thought\"><span>刚冒出来</span>'+esc(th.text)+'</div>';return}\n", '在想');
  fs.writeFileSync(IDX, idx);
}

let dash = dash0;
const DI = "import { thinkingOf } from './thinking.js';", DF = '      thinking: (() =>';
if (dash.includes('emotionLayers')) console.log('dashboard-projection.js 已经改过，跳过');
else if (!dash.includes(DI) || !dash.includes(DF)) console.log('提醒：快照里没找到「在想」那行（在想补丁没打？），副情绪先不进快照，网页会自己算欲望克制');
else {
  dash = dash.replace(DI, DI + "\nimport { emotionLayers } from './emotion.js';").replace(DF, '      ...(() => { try { return emotionLayers(state, generatedAt); } catch { return {}; } })(),\n' + DF);
  fs.writeFileSync(DASH, dash);
}

try {
  const html = fs.readFileSync(IDX, 'utf8');
  const code = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
  new Function(code);
  console.log('  ✓ 此刻页脚本语法通过');
  for (const k of ['const RINGS=', 'DR()', '欲望 · 克制 ›', '刚冒出来', '.0017']) if (!html.includes(k)) back('index.html 缺 ' + k);
  console.log('  ✓ 三环星系、左上角欲望克制、心情下面、在想都在');
  if (dash !== dash0) {
    const { buildDashboardSnapshot } = await import(pathToFileURL(DASH).href + '?t=' + Date.now());
    const sn = buildDashboardSnapshot({ drives: { libido: .5, restraint: .4 }, emotion: { valence: .6, arousal: .4, label: '安心' } }, {}, new Date());
    console.log('  ✓ 快照里：欲望 ' + sn?.emotion?.desire + ' · 克制 ' + sn?.emotion?.restraint + ' · 副情绪 ' + (sn?.emotion?.secondary ?? '无'));
    if (typeof sn?.emotion?.restraint !== 'number') back('快照里没有克制');
  }
} catch (e) { back('自检出错 ' + e.message); }
console.log('全部改好，自检通过。备份在 *' + TAG);
