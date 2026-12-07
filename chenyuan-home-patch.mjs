// 沉渊的第三个补丁（chenyuan 分支）：心潮小屋的此刻页挂到 /dashboard/home/。
// 用法：先把 xinchao/src/home/index.html 下载好，再 node chenyuan-home-patch.mjs [仓库目录]
// 可以重复跑，改过的会跳过。改之前备份到 /root/xinchao-home-backup-时间/，语法检查不过就全部退回原样。
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const HOME_ROUTE = `    // 沉渊：心潮小屋的网页。这里只给页面本身，数据要登录以后从 /dashboard/api/ 拿。
    if (request.method === 'GET' && (url.pathname === '/dashboard/home' || url.pathname === '/dashboard/home/')) {
      if (!config.dashboard.enabled) return send(response, 404, { error: 'not found' });
      const { readFile } = await import('node:fs/promises');
      const html = await readFile(new URL('./home/index.html', import.meta.url), 'utf8');
      response.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Frame-Options': 'DENY',
        'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'",
      });
      return response.end(html);
    }
`;

const once = (s, a, what) => { if (s.split(a).length !== 2) throw new Error('找不到' + what); };

const EDITS = [
  {
    file: 'xinchao/src/server.js', name: '挂上 /dashboard/home/ 页面',
    done: (s) => s.includes("url.pathname === '/dashboard/home'"),
    apply: (s) => { const a = "    if (url.pathname.startsWith('/dashboard/api/')) {"; once(s, a, '看板接口那一段'); return s.replace(a, HOME_ROUTE + a); },
  },
  {
    file: 'xinchao/src/server.js', name: '快照里带上脉（心跳、呼吸、体温）',
    done: (s) => s.includes('snap.vitals = vitalsNow'),
    apply: (s) => {
      const a = '    return buildDashboardSnapshot(state, config, now, personalityCore);';
      once(s, a, '快照那一行');
      return s.replace(a, '    const snap = buildDashboardSnapshot(state, config, now, personalityCore);\n    try { snap.vitals = vitalsNow(state, now); } catch { /* 算不出就不给 */ }\n    return snap;');
    },
  },
  {
    file: 'xinchao/src/dashboard-projection.js', name: '情绪起伏给够两周的点',
    done: (s) => s.includes('state.emotionJournal : []).slice(-600)'),
    apply: (s) => { const a = 'state.emotionJournal : []).slice(-48)'; once(s, a, '情绪线那一行'); return s.replace(a, 'state.emotionJournal : []).slice(-600)'); },
  },
  {
    file: 'xinchao/src/dashboard-projection.js', name: '情绪星星给满七天',
    done: (s) => s.includes('marksWeek:'),
    apply: (s) => {
      const a = '      marks: recentMarks(state, generatedAt, { includePrivateText: Boolean(config.dashboard?.includePrivateText) }),';
      once(s, a, '情绪浮标那一行');
      return s.replace(a, a + "\n      // 沉渊：小屋的情绪起伏要看三天、两周，浮标给满心潮存着的七天\n      marksWeek: (Array.isArray(state.emotionMarks) ? state.emotionMarks : []).map((m) => ({ at: m.at, lastAt: m.lastAt ?? null, word: m.word, n: m.n ?? 1, why: (config.dashboard?.includePrivateText && m.note) || '' })),");
    },
  },
];

const repo = process.argv[2] || '/home/ubuntu/xinchao-nian';
if (!existsSync(join(repo, 'xinchao/src/home/index.html'))) {
  console.error('页面文件没下载到：' + join(repo, 'xinchao/src/home/index.html'));
  process.exit(1);
}
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const backup = '/root/xinchao-home-backup-' + stamp;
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
  for (const f of files) execFileSync(process.execPath, ['--check', join(repo, f)], { stdio: 'pipe' });
  console.log('全部改好，语法检查通过。原文件备份在 ' + backup);
} catch (error) {
  for (const f of files) writeFileSync(join(repo, f), original[f]);
  console.error('出错了，已经全部退回原样：' + (error.stderr ? String(error.stderr) : error.message));
  process.exit(1);
}
