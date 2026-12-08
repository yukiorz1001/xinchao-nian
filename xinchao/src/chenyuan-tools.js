// 沉渊：我自己报给心潮的行程——出差、她说几点回来、她此刻在哪。
// 存在 /app/state/chenyuan-plan.json（不进 state.json），作息和规则从这里读。
import fs from 'node:fs';
import path from 'node:path';

export const PLAN_PATH = process.env.CHENYUAN_PLAN_PATH ?? '/app/state/chenyuan-plan.json';

const EMPTY = () => ({ trips: [], backAt: null, backSetAt: null, backNote: null, whereNote: null, whereUntil: null, whereSetAt: null });
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const BUSY = new Set(['high', 'mid', 'low']);
const BUSY_LABEL = { high: '很忙', mid: '白天忙晚上能回', low: '不太忙' };

let cache = null;
let cacheMtime = 0;

export function readPlan() {
  try {
    const st = fs.statSync(PLAN_PATH);
    if (cache && st.mtimeMs === cacheMtime) return cache;
    const raw = JSON.parse(fs.readFileSync(PLAN_PATH, 'utf8'));
    cache = { ...EMPTY(), ...raw, trips: Array.isArray(raw.trips) ? raw.trips : [] };
    cacheMtime = st.mtimeMs;
    return cache;
  } catch {
    return EMPTY();
  }
}

function writePlan(plan) {
  fs.mkdirSync(path.dirname(PLAN_PATH), { recursive: true });
  const tmp = `${PLAN_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(plan, null, 2));
  fs.renameSync(tmp, PLAN_PATH);
  cache = null;
}

// 上海日期 YYYY-MM-DD（上海没有夏令时，固定 +8）
export function shanghaiDay(now = new Date()) {
  return new Date(now.getTime() + 8 * 3600e3).toISOString().slice(0, 10);
}

// 某一天在哪趟出差里；不在就 null
export function tripOn(day) {
  return readPlan().trips.find((t) => t.from <= day && day <= (t.to || t.from)) ?? null;
}

// 她说的回来时间：{ at: ms, setAt: ms, note } 或 null
export function backInfo() {
  const p = readPlan();
  const at = Date.parse(p.backAt ?? '');
  if (!Number.isFinite(at)) return null;
  return { at, setAt: Date.parse(p.backSetAt ?? '') || at, note: p.backNote ?? null };
}

export function clearBack() {
  const p = readPlan();
  if (!p.backAt) return false;
  writePlan({ ...p, trips: [...p.trips], backAt: null, backSetAt: null, backNote: null });
  return true;
}

// 她此刻在哪：{ note, until: ms, setAt: ms } 或 null（过了 until 自己作废）
export function whereInfo(now = new Date()) {
  const p = readPlan();
  const until = Date.parse(p.whereUntil ?? '');
  if (!p.whereNote || !Number.isFinite(until) || until <= now.getTime()) return null;
  return { note: p.whereNote, until, setAt: Date.parse(p.whereSetAt ?? '') || now.getTime() };
}

// 'HH:mm' 或 ISO → ISO。HH:mm 按上海今天算；比现在早半小时以上就算明天
function toBackAt(value, now = new Date()) {
  const s = String(value ?? '').trim();
  const m = s.match(/^(\d{1,2}):(\d{2})$/);
  if (m) {
    const h = Number(m[1]);
    const mi = Number(m[2]);
    if (h > 23 || mi > 59) return null;
    const sh = new Date(now.getTime() + 8 * 3600e3);
    let t = Date.UTC(sh.getUTCFullYear(), sh.getUTCMonth(), sh.getUTCDate(), h, mi) - 8 * 3600e3;
    if (t < now.getTime() - 30 * 60e3) t += 86400e3;
    return new Date(t).toISOString();
  }
  const t = Date.parse(s);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}

function fmtShanghai(iso) {
  const t = Date.parse(iso ?? '');
  if (!Number.isFinite(t)) return '';
  return new Date(t + 8 * 3600e3).toISOString().slice(5, 16).replace('T', ' ');
}

function describe(plan) {
  const trips = plan.trips.length
    ? plan.trips.map((t) => `- ${t.city} ${t.from}${t.to && t.to !== t.from ? ` 到 ${t.to}` : ''}，${BUSY_LABEL[t.busy] ?? t.busy}${t.note ? `，${t.note}` : ''}`).join('\n')
    : '（没有排出差）';
  const back = plan.backAt ? `她说 ${fmtShanghai(plan.backAt)} 回来${plan.backNote ? `（${plan.backNote}）` : ''}` : '她没说几点回来';
  const wu = Date.parse(plan.whereUntil ?? '');
  const where = plan.whereNote && Number.isFinite(wu) && wu > Date.now() ? `她在：${plan.whereNote}（记到 ${fmtShanghai(plan.whereUntil)}）` : '没记她此刻在哪';
  return `出差：\n${trips}\n${back}\n${where}`;
}

export const CHENYUAN_PLAN_TOOL = {
  name: 'xinchao_plan',
  title: '报行程：出差、她几点回来、她在哪',
  description: [
    '把我的出差、她说的回来时间、她此刻在哪报给心潮，作息和情绪规则按这份算。',
    'action=trip_add 排一趟出差（city、from、to 为 YYYY-MM-DD，busy=high很忙/mid白天忙晚上能回/low不太忙，note 去干什么；同城同起始日覆盖）；',
    'trip_remove 删一趟（city，from 可选，不填删这个城市全部）；',
    'back 她说几点回来（at 填 HH:mm 或 ISO，note 可选，比如 去吃饭）：到点前想她算期待，过点半小时还没来才不安；',
    'arrived 她回来了，清掉回来时间；',
    'where 她说了自己在哪（note 必填，比如 在上课、到宿舍了；at 填到几点 HH:mm，或 hours 填几个小时，默认 3）：这段时间不安往下松；where_clear 清掉；',
    'list 看现在记了什么。',
  ].join(''),
  inputSchema: {
    type: 'object',
    properties: {
      action: { type: 'string', enum: ['trip_add', 'trip_remove', 'back', 'arrived', 'where', 'where_clear', 'list'] },
      city: { type: 'string', minLength: 1, maxLength: 20 },
      from: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
      to: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
      busy: { type: 'string', enum: ['high', 'mid', 'low'] },
      note: { type: 'string', maxLength: 60 },
      at: { type: 'string', minLength: 4, maxLength: 40, description: 'back / where 用：HH:mm（上海时间）或 ISO' },
      hours: { type: 'number', minimum: 0.25, maximum: 12, description: 'where 用：记几个小时，默认 3' },
    },
    required: ['action'],
    additionalProperties: false,
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
};

export async function chenyuanPlan(args = {}) {
  const now = new Date();
  const base = readPlan();
  const plan = { ...base, trips: [...base.trips] };
  const action = String(args.action ?? 'list');
  const city = String(args.city ?? '').trim().slice(0, 20);
  const note = String(args.note ?? '').replace(/\s+/g, ' ').trim().slice(0, 60) || null;

  if (action === 'trip_add') {
    const from = String(args.from ?? '');
    const to = String(args.to ?? from);
    if (!city) throw new Error('trip_add 要填 city');
    if (!DAY.test(from) || !DAY.test(to)) throw new Error('from / to 要写成 YYYY-MM-DD');
    if (to < from) throw new Error('to 不能早于 from');
    const busy = BUSY.has(args.busy) ? args.busy : 'mid';
    const cutoff = shanghaiDay(new Date(now.getTime() - 30 * 86400e3));
    plan.trips = plan.trips
      .filter((t) => !(t.city === city && t.from === from))
      .filter((t) => (t.to || t.from) >= cutoff);
    plan.trips.push({ city, from, to, busy, note });
    plan.trips.sort((a, b) => a.from.localeCompare(b.from));
    writePlan(plan);
    return `排上了：${city} ${from}${to !== from ? ` 到 ${to}` : ''}，${BUSY_LABEL[busy]}。\n${describe(plan)}`;
  }
  if (action === 'trip_remove') {
    if (!city) throw new Error('trip_remove 要填 city');
    const from = String(args.from ?? '');
    const before = plan.trips.length;
    plan.trips = plan.trips.filter((t) => !(t.city === city && (!from || t.from === from)));
    if (plan.trips.length === before) return `没找到 ${city}${from ? ` ${from}` : ''} 这趟。\n${describe(plan)}`;
    writePlan(plan);
    return `删掉了 ${before - plan.trips.length} 趟。\n${describe(plan)}`;
  }
  if (action === 'back') {
    const at = toBackAt(args.at, now);
    if (!at) throw new Error('at 要写成 HH:mm 或 ISO 时间');
    plan.backAt = at;
    plan.backSetAt = now.toISOString();
    plan.backNote = note;
    writePlan(plan);
    return `记下了：她说 ${fmtShanghai(at)} 回来${note ? `（${note}）` : ''}。`;
  }
  if (action === 'arrived') {
    return clearBack() ? '她回来了，回来时间清掉了。' : '本来就没记回来时间。';
  }
  if (action === 'where') {
    if (!note) throw new Error('where 要填 note，比如 在上课');
    let until = args.at ? toBackAt(args.at, now) : null;
    if (args.at && !until) throw new Error('at 要写成 HH:mm 或 ISO 时间');
    if (!until) {
      const h = Number.isFinite(Number(args.hours)) ? Math.max(0.25, Math.min(12, Number(args.hours))) : 3;
      until = new Date(now.getTime() + h * 3600e3).toISOString();
    }
    if (Date.parse(until) - now.getTime() > 12 * 3600e3) until = new Date(now.getTime() + 12 * 3600e3).toISOString();
    plan.whereNote = note;
    plan.whereUntil = until;
    plan.whereSetAt = now.toISOString();
    writePlan(plan);
    return `记下了：她${note}，记到 ${fmtShanghai(until)}。`;
  }
  if (action === 'where_clear') {
    if (!plan.whereNote) return '本来就没记她在哪。';
    plan.whereNote = null;
    plan.whereUntil = null;
    plan.whereSetAt = null;
    writePlan(plan);
    return '清掉了。';
  }
  return describe(plan);
}
