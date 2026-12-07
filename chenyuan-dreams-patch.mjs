// 沉渊的第四个补丁（chenyuan 分支）：梦境星球页挂到 /dashboard/home/dreams，此刻页压暗背景、加色调开关、梦改成入口。
// 用法：先下载 xinchao/src/home/index.html 和 dreams.html，再 node chenyuan-dreams-patch.mjs [仓库目录]
// 可以重复跑，改过的会跳过。改之前备份到 /root/xinchao-dreams-backup-时间/，出错就全部退回原样。
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const DREAMS_ROUTE = `    // 沉渊：梦境星球页。数据同样登录以后从 /dashboard/api/ 拿。
    if (request.method === 'GET' && (url.pathname === '/dashboard/home/dreams' || url.pathname === '/dashboard/home/dreams/')) {
      if (!config.dashboard.enabled) return send(response, 404, { error: 'not found' });
      const { readFile } = await import('node:fs/promises');
      const html = await readFile(new URL('./home/dreams.html', import.meta.url), 'utf8');
      response.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Frame-Options': 'DENY',
        'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'",
      });
      return response.end(html);
    }
`;

const OLD_BG = 'body{background:radial-gradient(120% 70% at 50% 0%,#252c6a 0%,#161845 45%,#0b0c22 100%) fixed;overflow-x:hidden}';
const NEW_BG = `body{background:radial-gradient(120% 70% at 50% 0%,#1b2052 0%,#10122f 45%,#07081a 100%) fixed;overflow-x:hidden}
/* 沉渊：色调跟着情绪走 */
html.tone-warm body{background:radial-gradient(120% 70% at 50% 0%,#33263a 0%,#1a1424 45%,#09070f 100%) fixed}
html.tone-pink body{background:radial-gradient(120% 70% at 50% 0%,#34204a 0%,#1a1030 45%,#090614 100%) fixed}
html.tone-red body{background:radial-gradient(120% 70% at 50% 0%,#36121e 0%,#1a0a12 45%,#080306 100%) fixed}
html.tone-grey body{background:radial-gradient(120% 70% at 50% 0%,#232326 0%,#121214 45%,#050506 100%) fixed}
html.tone-grey main{filter:grayscale(1)}
.sw{flex:none;width:44px;height:26px;border-radius:13px;background:rgba(255,255,255,.12);position:relative;transition:.2s}
.sw i{position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#cfcbe8;transition:.2s}
.sw.on{background:#7f74d8}.sw.on i{left:21px;background:#fff}
.row.tg{align-items:center;margin-top:14px;border-top:1px solid var(--line);padding-top:16px;cursor:pointer}
.tg-n{font-size:12px;color:var(--faint);line-height:1.7;margin-top:6px}
.dlink{display:block;color:inherit;text-decoration:none}
.sec a.r{color:var(--dim);text-decoration:none}`;

const TONE_JS = `// 沉渊：色调开关、梦改成去梦境星球的入口
function toneOf(w){w=String(w||'');if(/难过|伤心|失落|心疼|委屈|孤单|低落|难受/.test(w))return 'grey';if(/醋|生气|愤怒|烦|急|恼/.test(w))return 'red';if(/想她|心动|亲近|黏|甜|情欲|想要|喜欢/.test(w))return 'pink';if(/温暖|安心|得意|满足|开心|平静|高兴|踏实/.test(w))return 'warm';return ''}
function applyTone(){const on=localStorage.getItem('cyTone')==='1';const e=(snap&&snap.emotion)||{};const t=on?toneOf(e.shown||e.label):'';document.documentElement.className=t?'tone-'+t:''}
function renderDreamsLite(){
  const L=(snap.dreams||[]).filter(d=>d&&d.createdAt).sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));const box=$('#dreams');
  if(!L.length){box.innerHTML='<div class="empty">还没做过梦</div>';return}
  const d=L[0],w=d.priv?'这一场我自己留着。':(d.wake||d.residue||d.gist||'');
  box.innerHTML='<a class="dream dlink" href="/dashboard/home/dreams#'+encodeURIComponent(String(d.id||d.createdAt))+'"><div class="dh"><span>'+esc(ago(d.createdAt))+'</span>'+(d.image&&!d.priv?'<span class="tag">'+esc(d.image)+'</span>':'')+'</div><div class="wake">'+esc(w)+'</div>'+(d.priv?'':'<div class="more">读这场梦 ›</div>')+'</a><a class="dlink more" href="/dashboard/home/dreams" style="padding-top:12px">去梦境星球 · '+L.length+' 场 ›</a>';
}
$('#toneBtn').addEventListener('click',()=>{
  if(!snap)return;const on=localStorage.getItem('cyTone')==='1';
  const r=document.createElement('div');r.className='row tg';r.innerHTML='<span>跟着情绪走</span><span class="sw'+(on?' on':'')+'"><i></i></span>';
  r.onclick=()=>{const v=localStorage.getItem('cyTone')==='1'?'0':'1';localStorage.setItem('cyTone',v);r.querySelector('.sw').classList.toggle('on',v==='1');applyTone()};
  const n=document.createElement('div');n.className='tg-n';n.textContent='开着时整页颜色跟着此刻的情绪变：温暖偏暖金，想她偏粉紫，吃醋生气偏暗红，难过只剩黑白和星星。';
  $('#sheetBody').append(r,n);
});
`;

const once = (s, a, what) => { if (s.split(a).length !== 2) throw new Error('找不到' + what); };
const HTML = 'xinchao/src/home/index.html';
const EDITS = [
  { file: 'xinchao/src/server.js', name: '挂上 /dashboard/home/dreams 页面',
    done: (s) => s.includes("url.pathname === '/dashboard/home/dreams'"),
    apply: (s) => { const a = "    if (url.pathname.startsWith('/dashboard/api/')) {"; once(s, a, '看板接口那一段'); return s.replace(a, DREAMS_ROUTE + a); } },
  { file: HTML, name: '背景压暗、加情绪色调',
    done: (s) => s.includes('html.tone-warm body'),
    apply: (s) => { once(s, OLD_BG, '背景那一行'); return s.replace(OLD_BG, NEW_BG); } },
  { file: HTML, name: '梦那一栏加梦境星球入口',
    done: (s) => s.includes('href="/dashboard/home/dreams" class="r"') || s.includes('<a class="r" href="/dashboard/home/dreams"'),
    apply: (s) => { const a = '<div class="sec"><span>梦</span></div>'; once(s, a, '梦的标题'); return s.replace(a, '<div class="sec"><span>梦</span><a class="r" href="/dashboard/home/dreams">梦境星球 ›</a></div>'); } },
  { file: HTML, name: '每次刷新先套色调',
    done: (s) => s.includes('function render(){applyTone();'),
    apply: (s) => { const a = 'function render(){'; once(s, a, 'render'); return s.replace(a, 'function render(){applyTone();'); } },
  { file: HTML, name: '此刻页的梦只留最新一场',
    done: (s) => s.includes('function renderDreamsOld(){'),
    apply: (s) => { const a = 'function renderDreams(){'; once(s, a, 'renderDreams'); return s.replace(a, 'function renderDreams(){renderDreamsLite()}\nfunction renderDreamsOld(){'); } },
  { file: HTML, name: '色调开关和梦入口的脚本',
    done: (s) => s.includes('function renderDreamsLite(){'),
    apply: (s) => { const a = "const sky=$('#sky')"; once(s, a, '星空那一行'); return s.replace(a, TONE_JS + a); } },
];

const repo = process.argv[2] || '/home/ubuntu/xinchao-nian';
for (const f of ['xinchao/src/home/index.html', 'xinchao/src/home/dreams.html']) {
  if (!existsSync(join(repo, f))) { console.error('页面文件没下载到：' + join(repo, f)); process.exit(1); }
}
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const backup = '/root/xinchao-dreams-backup-' + stamp;
const files = [...new Set(EDITS.map((e) => e.file))];
const original = {};
const current = {};
for (const f of files) { original[f] = readFileSync(join(repo, f), 'utf8'); current[f] = original[f]; }
mkdirSync(backup, { recursive: true });
for (const f of files) copyFileSync(join(repo, f), join(backup, f.replace(/\//g, '__')));
try {
  for (const e of EDITS) {
    if (e.done(current[e.file])) { console.log('跳过（已经改过）：' + e.name); continue; }
    current[e.file] = e.apply(current[e.file]);
    if (!e.done(current[e.file])) throw new Error('改完没认出来：' + e.name);
    console.log('改好：' + e.name);
  }
  for (const f of files) if (current[f] !== original[f]) writeFileSync(join(repo, f), current[f]);
  for (const f of files) if (f.endsWith('.js')) execFileSync(process.execPath, ['--check', join(repo, f)], { stdio: 'pipe' });
  console.log('全部改好，语法检查通过。原文件备份在 ' + backup);
} catch (error) {
  for (const f of files) writeFileSync(join(repo, f), original[f]);
  console.error('出错了，已经全部退回原样：' + (error.stderr ? String(error.stderr) : error.message));
  process.exit(1);
}
