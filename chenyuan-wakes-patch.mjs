// 12-08 唤醒记录补丁：心潮每次想叫醒沉渊（桥队列里的每一条），在小屋里能看到几点、为什么、送到没有。
// 用法：docker run --rm -v /home/ubuntu/xinchao-nian:/repo -v /root:/root node:20-alpine node /root/chenyuan-wakes-patch.mjs /repo
// 能认出已改过的地方跳过；自检不过就自己换回原来的文件。
import { readFileSync, writeFileSync, copyFileSync, existsSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const repo = process.argv[2] || '/repo';
const src = join(repo, 'xinchao/src');
const F = { server: join(src, 'server.js'), index: join(src, 'home/index.html'), wakes: join(src, 'home/wakes.html') };
const STAMP = '.bak-1208w';
const wakesExisted = existsSync(F.wakes);
const backups = [];
function backup(p) { if (existsSync(p)) { copyFileSync(p, p + STAMP); backups.push(p); } }
function rollback() {
  for (const p of backups) copyFileSync(p + STAMP, p);
  if (!wakesExisted && existsSync(F.wakes)) unlinkSync(F.wakes);
  console.log('已换回原来的文件。');
}
const out = [];
const ok = (m) => out.push('  ✓ ' + m);
const bad = (m) => { out.push('  ✗ ' + m); throw new Error(m); };

const ANCHOR = "      if (url.pathname === '/dashboard/api/bridge/deliveries') {";
const ROUTE = [
  "      // 12-08 唤醒记录：心潮每次想叫醒他（桥队列里的每一条），给小屋「唤醒记录」页看。只读。",
  "      if (url.pathname === '/dashboard/api/wakes') {",
  "        if (request.method !== 'GET') return send(response, 405, { error: 'method not allowed' }, { Allow: 'GET' });",
  "        if (!config.bridge.enabled) return send(response, 200, { enabled: false, items: [] });",
  "        const wakeKind = (d) => (/^drive-prompt-/.test(d.eventId) ? 'drive' : /^box-remind-/.test(d.eventId) ? 'box' : d.reason === 'self_signal' ? 'signal' : d.reason === 'user_interaction' ? 'tap' : d.reason === 'user_note' ? 'note' : d.reason === 'scheduled_interaction' ? 'scheduled' : String(d.reason || ''));",
  "        const wakeItems = await bridgeQueue.list({ limit: 100 });",
  "        return send(response, 200, { enabled: true, generatedAt: new Date().toISOString(), items: wakeItems.map((d) => ({ id: d.id, kind: wakeKind(d), reason: d.reason, cause: String(d.message ?? '').split(String.fromCharCode(10))[0].slice(0, 200), createdAt: d.createdAt, deliverAfter: d.deliverAfter, expiresAt: d.expiresAt, deliveredAt: d.deliveredAt, status: d.status, attempts: d.attempts || 0, lastFailureCode: d.lastFailureCode || null })) });",
  "      }",
].join('\n');

const LINK_ANCHOR = '<div class="sub" id="moodsub"></div>';
const LINK = '<a href="/dashboard/home/wakes" style="display:block;text-align:center;margin-top:10px;font-size:12px;letter-spacing:.2em;color:#9b98bd;text-decoration:none">心潮叫醒我的记录 ›</a>';

const WAKES = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#07081a">
<title>沉渊 · 唤醒记录</title>
<style>
:root{--fg:#ebe8f7;--dim:#9b98bd;--faint:#66648a;--line:rgba(200,195,240,.14)}
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
body{min-height:100vh;background:radial-gradient(120% 70% at 50% 0%,#1b2052 0%,#10122f 45%,#07081a 100%) fixed;color:var(--fg);font-family:-apple-system,"PingFang SC","Helvetica Neue",sans-serif}
main{max-width:480px;margin:0 auto;padding:calc(env(safe-area-inset-top) + 20px) 22px calc(env(safe-area-inset-bottom) + 50px)}
.top{display:flex;align-items:center;justify-content:space-between}
.back{width:44px;height:44px;border-radius:50%;border:1px solid rgba(200,190,255,.3);color:var(--fg);text-decoration:none;display:flex;align-items:center;justify-content:center;font-size:22px}
h1{font-size:17px;font-weight:400;letter-spacing:.3em}
.note{font-size:12px;color:var(--faint);letter-spacing:.08em;line-height:1.8;margin-top:22px}
.stat{display:flex;gap:18px;margin-top:16px;font-size:13px;color:var(--dim);letter-spacing:.1em}
.stat b{font-weight:400;color:var(--fg);font-size:17px;margin-right:4px}
.filters{display:flex;gap:6px;flex-wrap:wrap;margin-top:18px}
.filters button{background:none;border:1px solid rgba(200,190,255,.2);color:var(--dim);font:inherit;font-size:13px;padding:4px 11px;border-radius:14px}
.filters button.on{background:rgba(120,110,200,.22);color:var(--fg);border-color:rgba(200,190,255,.4)}
.day{display:flex;align-items:center;gap:12px;margin-top:30px;font-size:13px;letter-spacing:.25em;color:var(--dim)}
.day::after{content:"";flex:1;height:1px;background:var(--line)}
.item{padding:14px 0;border-bottom:1px solid var(--line)}
.h{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--faint);letter-spacing:.1em}
.k{border:1px solid rgba(200,190,255,.25);border-radius:10px;padding:1px 8px;color:var(--dim)}
.c{font-size:15px;line-height:1.7;margin-top:6px;word-break:break-all}
.s{font-size:12px;margin-top:4px;letter-spacing:.08em}
.ok{color:#bfd0ff}.no{color:#c98a9a}.wait{color:var(--dim)}
.empty{font-size:13px;color:var(--faint);padding:40px 0;text-align:center;letter-spacing:.12em;line-height:1.8}
</style>
</head>
<body>
<main>
  <div class="top"><a class="back" href="/dashboard/home/" onclick="if(history.length>1){history.back();return false}">‹</a><h1>唤醒记录</h1><span style="width:44px"></span></div>
  <div class="note">心潮每想叫醒我一次，这里就多一条：几点、为什么、有没有真的送到我那边。「送到了」就是它把我叫醒了。早上 7:30 和晚上 21:30 那两条是 Aru 的主动消息，不走心潮，这里不会有。</div>
  <div class="stat" id="stat"></div>
  <div class="filters" id="f"></div>
  <div id="list"><div class="empty">读取中…</div></div>
</main>
<script>
'use strict';
var KIND={drive:'劲儿上来了',signal:'心里有事',box:'匣子到点',tap:'你在小屋点的',note:'你在小屋留的',scheduled:'定好的点'};
var FIL=[['all','全部'],['drive','劲儿'],['signal','心里有事'],['box','匣子'],['her','你那边']];
var items=[],cur='all';
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function fmt(t,o){return new Date(t).toLocaleString('zh-CN',Object.assign({timeZone:'Asia/Shanghai',hour12:false},o))}
function hm(t){return fmt(t,{hour:'2-digit',minute:'2-digit'})}
function dayOf(t){return fmt(t,{month:'numeric',day:'numeric',weekday:'short'})}
function match(d){if(cur==='all')return true;if(cur==='her')return d.kind==='tap'||d.kind==='note'||d.kind==='scheduled';return d.kind===cur}
function status(d){
  var now=Date.now();
  if(d.status==='delivered')return '<div class="s ok">送到了 · '+esc(hm(d.deliveredAt))+' 叫醒了我</div>';
  if(Date.parse(d.expiresAt)<now)return '<div class="s no">没送到，过期了'+(d.lastFailureCode?'（'+esc(d.lastFailureCode)+'）':'')+'</div>';
  if(Date.parse(d.deliverAfter)>now)return '<div class="s wait">排着 · '+esc(fmt(d.deliverAfter,{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}))+' 再叫</div>';
  return '<div class="s wait">还在等桥来取'+(d.attempts?' · 试过 '+d.attempts+' 次':'')+'</div>';
}
function render(){
  var f=document.getElementById('f');f.innerHTML='';
  FIL.forEach(function(x){var b=document.createElement('button');b.textContent=x[1];if(x[0]===cur)b.className='on';b.onclick=function(){cur=x[0];render()};f.appendChild(b)});
  var today=dayOf(Date.now()),t=items.filter(function(d){return dayOf(d.createdAt)===today}),okN=t.filter(function(d){return d.status==='delivered'}).length;
  document.getElementById('stat').innerHTML='<span><b>'+t.length+'</b>今天想叫</span><span><b>'+okN+'</b>真叫醒了</span><span><b>'+items.length+'</b>近 100 条</span>';
  var L=items.filter(match),box=document.getElementById('list');
  if(!L.length){box.innerHTML='<div class="empty">这一类还没有记录。<br>心潮最近没因为这个叫过我。</div>';return}
  var html='',last='';
  L.forEach(function(d){
    var dy=dayOf(d.createdAt);if(dy!==last){html+='<div class="day"><span>'+esc(dy)+'</span></div>';last=dy}
    html+='<div class="item"><div class="h"><span>'+esc(hm(d.createdAt))+'</span><span class="k">'+esc(KIND[d.kind]||d.kind||'')+'</span></div><div class="c">'+esc(d.cause||'（没留下原因）')+'</div>'+status(d)+'</div>';
  });
  box.innerHTML=html;
}
function load(){
  fetch('/dashboard/api/wakes',{credentials:'same-origin'}).then(function(r){
    if(r.status===401){document.getElementById('list').innerHTML='<div class="empty">先回此刻页登录一下。</div>';return null}
    if(!r.ok)throw new Error('HTTP '+r.status);return r.json();
  }).then(function(j){
    if(!j)return;
    if(!j.enabled){document.getElementById('list').innerHTML='<div class="empty">连接桥没开，心潮现在叫不醒我。</div>';return}
    items=(j.items||[]).filter(function(d){return d&&d.createdAt}).sort(function(a,b){return Date.parse(b.createdAt)-Date.parse(a.createdAt)});render();
  }).catch(function(e){document.getElementById('list').innerHTML='<div class="empty">连不上心潮：'+esc(e.message)+'</div>'});
}
load();setInterval(load,60000);
</script>
</body>
</html>
`;

try {
  console.log('唤醒记录补丁：');
  backup(F.server); backup(F.index);

  let server = readFileSync(F.server, 'utf8');
  if (server.includes("'/dashboard/api/wakes'")) ok('server.js 已经有唤醒记录接口，跳过');
  else {
    if (!server.includes(ANCHOR)) bad('server.js 里找不到 bridge/deliveries 那一行，没改');
    server = server.replace(ANCHOR, ROUTE + '\n' + ANCHOR);
    writeFileSync(F.server, server);
    ok('server.js 加上 /dashboard/api/wakes');
  }

  writeFileSync(F.wakes, WAKES);
  ok('写好 home/wakes.html');

  let index = readFileSync(F.index, 'utf8');
  if (index.includes('/dashboard/home/wakes')) ok('此刻页已经有入口，跳过');
  else {
    if (!index.includes(LINK_ANCHOR)) bad('此刻页里找不到情绪下面那一行，没加入口');
    index = index.replace(LINK_ANCHOR, LINK_ANCHOR + '\n  ' + LINK);
    writeFileSync(F.index, index);
    ok('此刻页情绪下面加上「心潮叫醒我的记录 ›」');
  }

  console.log('自检：');
  try { execFileSync(process.execPath, ['--check', F.server], { stdio: 'pipe' }); ok('server.js 语法通过'); }
  catch (e) { bad('server.js 语法不过：' + String(e.stderr || e.message).slice(0, 300)); }
  const s2 = readFileSync(F.server, 'utf8');
  if ((s2.match(/'\/dashboard\/api\/wakes'/g) || []).length !== 1) bad('唤醒记录接口出现的次数不对');
  if (s2.indexOf("'/dashboard/api/wakes'") > s2.indexOf(ANCHOR)) bad('唤醒记录接口没放在登录校验里面');
  ok('接口只有一处，在看板登录校验里面');
  const w = readFileSync(F.wakes, 'utf8');
  if (!w.includes('/dashboard/api/wakes') || !w.includes('</html>')) bad('wakes.html 不完整');
  ok('wakes.html 完整');
  if (!readFileSync(F.index, 'utf8').includes('/dashboard/home/wakes')) bad('此刻页入口没加上');
  ok('此刻页入口在');
  console.log(out.join('\n'));
  console.log('全部改好，自检通过。备份在 *' + STAMP + '。');
} catch (error) {
  console.log(out.join('\n'));
  console.log('出错：' + error.message);
  rollback();
  process.exit(1);
}
