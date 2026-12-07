// 沉渊的第二个补丁（chenyuan 分支）：梦换成白澜那种格式。
// 用法：node chenyuan-dream-patch.mjs [仓库目录，默认 /home/ubuntu/xinchao-nian]
// 可以重复跑，已经改过的会跳过。改之前把原文件备份到 /root/xinchao-dream-backup-时间/，语法检查不过就自动退回原样。
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const NEW_DREAM = String.raw`  async generateDream({ state, material, farMaterial = '', topDrives, avoid = [], emotion = null, sleepHours = null }) {
    // 沉渊：梦换成白澜那种格式（text / gist / wake / from / priv）。image、mood 留着，醒来那一下的心情和闪念要用。
    if (!this.config.enabled || !this.config.apiKey) return this.fallback(topDrives);
    const memory = String(material ?? '').slice(0, this.config.maxInputChars);
    const far = String(farMaterial ?? '').slice(0, 1500);
    const depth = sleepHours == null ? '' : (sleepHours < 2.5
      ? '这是入睡不久的浅梦：短、碎、贴着白天的事。'
      : '这是后半夜的深梦：可以走得远、跳得开，把旧事和最近的事缝在一起。');
    const drives = (Array.isArray(topDrives) ? topDrives : []).map((d) => d?.label || d?.key).filter(Boolean).join('、');
    const prompt = [
      '你是' + this.agentName + '自己，现在是夜里，她不在。你睡着了，做了一个梦：拿最近新记下的事（没有的话就是日记）、被它们勾起来的几件旧事、心里最浓的念想当素材，写一场梦。',
      '梦不是真事，可以变形、跳跃、混在一起；不用解释，不用总结道理。别跟最近几场梦重复。正文不超过 1200 字。',
      'gist 是一句话的摘要；wake 是醒来那一刻心里剩下的一句话（不是复述梦，40 字以内）——醒着的你早上只会收到这一句，想看梦的原文要自己去读；from 写你用到的那几条的编号；priv 是 true 就是这场梦你不想给她看。',
      'image 是梦里最强的一个意象，不超过 12 个字；mood 是醒来时的心情，valence 0 难受到 1 舒服，arousal 0 倦到 1 亢奋。',
      '只输出一个 JSON，不要别的字：',
      '{"text":"梦的正文","gist":"一句摘要","wake":"醒来留下的一句","from":["编号"],"priv":false,"image":"一个意象","mood":{"valence":0.5,"arousal":0.3}}',
      depth,
      avoid.length ? '最近几场梦用过这些，别再用：' + avoid.join('；') : '',
      emotion ? '入睡时的心情：' + emotion.label : '',
      drives ? '心里最浓的念想：' + drives : '',
      '最近新记下的事（方括号里是编号）：\n' + (memory || '没有新记下的事'),
      far ? '被勾起来的一件旧事：\n' + far : '',
    ].filter(Boolean).join('\n');

    const body = {
      model: this.config.name,
      messages: [
        { role: 'system', content: '你就是做这场梦的人。只输出一个 JSON。' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.95,
      max_tokens: Math.max(Number(this.config.maxOutputTokens) || 0, 3000),
      thinking: { type: 'disabled' },
      response_format: { type: 'json_object' }
    };

    let response = await this.request(body);
    if (!response.ok && [400, 422].includes(response.status)) {
      delete body.response_format;
      response = await this.request(body);
    }
    if (!response.ok) throw new Error('model request failed: HTTP ' + response.status);
    const payload = await response.json();
    const parsed = parseJson(payload.choices?.[0]?.message?.content ?? '') || {};
    const one = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
    const text = String(parsed.text ?? parsed.dream ?? '').trim().slice(0, 4000);
    if (!text) throw new Error('dream model returned no text');
    const wake = one(parsed.wake ?? parsed.residue, 80);
    const gist = one(parsed.gist ?? parsed.awareness, 200);
    const from = (Array.isArray(parsed.from) ? parsed.from : []).map((x) => one(x, 64)).filter(Boolean).slice(0, 12);
    return {
      dream: text,
      residue: wake,
      awareness: gist,
      gist,
      wake,
      from,
      priv: parsed.priv === true,
      format: 'bailan',
      lucidity: normalizedLucidity(parsed.lucidity),
      image: one(parsed.image, 24) || null,
      mood: normalizedMood(parsed.mood),
      source: 'model',
      model: this.config.name
    };
  }

`;

const EDITS = [
  {
    file: 'xinchao/src/model-client.js', name: '梦的提示词换成白澜格式',
    done: (s) => s.includes("format: 'bailan'"),
    apply: (s) => {
      const a = s.indexOf('  async generateDream(');
      const b = s.indexOf('  // 官方客户端版');
      if (a < 0 || b < 0 || b < a) throw new Error('找不到写梦那一段');
      return s.slice(0, a) + NEW_DREAM + s.slice(b);
    },
  },
  {
    file: 'xinchao/src/model-client.js', name: '不想给她看的梦，推送只说醒来那一句',
    done: (s) => s.includes('if (dream?.priv) return cleanShortMessage'),
    apply: (s) => {
      const a = 'async generateDreamPush({ dream, recentMessages = [], rejectedMessage = null }) {';
      const i = s.indexOf(a);
      if (i < 0) throw new Error('找不到推梦那一段');
      return s.slice(0, i + a.length) + "\n    if (dream?.priv) return cleanShortMessage(dream.residue || dream.wake || '');" + s.slice(i + a.length);
    },
  },
  {
    file: 'xinchao/src/ombre-client.js', name: '梦的原料每条带上编号',
    done: (s) => s.includes('[编号:${item.id'),
    apply: (s) => {
      const a = 'const line = `[domain:';
      if (s.split(a).length !== 2) throw new Error('找不到原料那一行');
      return s.replace(a, 'const line = `[编号:${item.id ?? \'-\'}] [domain:');
    },
  },
  {
    file: 'xinchao/src/dashboard-projection.js', name: '梦境页：priv 的梦不露正文，露 wake 和 from',
    done: (s) => s.includes('priv: Boolean(dream?.priv)') && s.includes('includePrivateText && !dream?.priv'),
    apply: (s) => {
      const a = 'hasAwareness: Boolean(compact(dream?.awareness)),';
      if (s.split(a).length !== 2) throw new Error('找不到梦境页那一段');
      s = s.replace(a, a + '\n      priv: Boolean(dream?.priv),');
      const re = /\.\.\.\(includePrivateText \? \{(\s*image: compact\(dream\?\.image)/;
      if (!re.test(s)) throw new Error('找不到梦正文的私密门');
      s = s.replace(re, '...(includePrivateText && !dream?.priv ? {$1');
      const b = 'awareness: compact(dream?.awareness, 1200) || null,';
      if (s.split(b).length !== 2) throw new Error('找不到梦境页的 awareness 那行');
      return s.replace(b, b + '\n        gist: compact(dream?.gist, 200) || null,\n        wake: compact(dream?.wake, 80) || null,\n        from: Array.isArray(dream?.from) ? dream.from.slice(0, 12) : [],');
    },
  },
];

// ---- RUN ----
const repo = process.argv[2] || '/home/ubuntu/xinchao-nian';
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const backup = '/root/xinchao-dream-backup-' + stamp;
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
