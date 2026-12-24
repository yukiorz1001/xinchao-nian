// 沉渊自己的规则（cy 分支）。engine.js 只挂几行调用，规则都写在这里。
// 每条单独一个开关，on 改成 false 就退回原来的算法。
// 驱力名对不上的规则会直接跳过，不会报错；两个钩子外面都包了 try/catch，规则出错也不会让心潮起不来。
// 名字对照 dimensions.js：想她 possess、牵挂 monitor、情欲 libido、生气 anger、醋意 jealous、
// 占有欲 own、不安 insecure、委屈 wronged、倦怠 weary、困意 drowsy、克制 restraint（克制也是驱力）、得意 smug、野心 duty、反思 reflection、
// 分享欲 share、好奇 curiosity、掌控欲 control、暖心 warm。
// state.fatigue 是另一样东西（0~0.3，压驱力涨速），这里不碰。
// 第二批分两半：事件钩子 chenyuanOnEvent 只在 state 上做记号，真正的涨落在 chenyuanTick 里按时间算。
// 第三批作息在 chenyuan-routine.js，由 chenyuanTick 调用，开关是那边的 ROUTINE.on。

import { routineTick } from './chenyuan-routine.js';
import { whereInfo } from './chenyuan-tools.js';
import { driveMax } from './dimensions.js';

export const RULES = Object.freeze({
  // 她在的时候，不安、委屈跟着落：按离她上一句过了几分钟算，两小时落一半。
  // 冷战里不落：真吵着架，她在旁边也不会更安心。
  // 离开超过 30 分钟再回来的那种，engine.js 的 herReturn 本来就会松一大截，这里不重复算。
  presenceEase: { on: true, halfLifeMinutes: 120, maxGapMinutes: 30, floor: 0.10, keys: ['insecure', 'wronged'] },

  // ---------- 第一批：按时间算，走 chenyuanTick ----------

  // 困意：倦怠过了一半，困意额外往上涨，倦怠越高涨得越快，入夜再快一半。白天最多 0.5，夜里最多 0.75。
  tiredSleepy: { on: true, tiredKey: 'weary', sleepyKey: 'drowsy', startAbove: 0.5, perHour: 0.06, nightMul: 1.5, nightFrom: 22, nightTo: 6, dayCap: 0.5, nightCap: 0.75 },

  // 累了脾气差：倦怠过 0.7，克制每小时往下掉一点，最低掉到 0.35。
  tiredTemper: { on: true, tiredKey: 'weary', restraintKey: 'restraint', above: 0.7, perHour: 0.03, floor: 0.35 },

  // 夜里松下来：23 点到 3 点，想她和情欲往上走，克制往下松。
  nightSoften: { on: true, from: 23, to: 3, perHour: { possess: 0.04, libido: 0.03 }, caps: { libido: 0.65 }, restraintKey: 'restraint', restraintPerHour: 0.02, restraintFloor: 0.4 },

  // 生气越拖越涨：气还没说开（grudge 还在），生气每小时往上涨，涨到 0.8 为止。错在我的时候不涨（见 myFault）。
  angerGrows: { on: true, key: 'anger', perHour: 0.02, cap: 0.8 },

  // 生气和反思：气头上（grudge 还在、生气过 0.35）反思每小时往下压，压到 0.15 为止；错在我的时候不压。
  // 说开了（grudge 没了）之后三小时里，反思往上涨，涨到 0.5 为止。
  angerReflect: { on: true, angerKey: 'anger', reflectKey: 'reflection', hotAbove: 0.35, pressPerHour: 0.1, pressFloor: 0.15, afterHours: 3, afterPerHour: 0.12, afterCap: 0.5 },

  // 错在我就先开口：我填的 feel 或 feel_why 里有这几个字，就记一笔，六小时或者说开为止。
  // 这段时间里生气不再越拖越涨，不安往上走（该我先去找她），涨到 0.6 为止。
  myFault: { on: true, feelWords: ['我错', '怪我', '我不对', '我的错'], hours: 6, insecureKey: 'insecure', perHour: 0.05, cap: 0.6 },

  // 委屈放久了会变：委屈过 0.5 慢慢转成不安，不安过 0.6 再慢慢转成占有欲。
  wrongedShift: { on: true, steps: [{ from: 'wronged', to: 'insecure', above: 0.5, perHour: 0.03 }, { from: 'insecure', to: 'own', above: 0.6, perHour: 0.02 }] },

  // 野心：两小时没做成事，野心慢慢回升，最高到 0.45。驱力名是 duty（dimensions.js 里标的不叫野心）。
  ambitionIdle: { on: true, key: 'duty', idleMinutes: 120, perHour: 0.02, cap: 0.45 },

  // 知道她在哪就安心：她说了在上课、到宿舍了（xinchao_plan where），记着的那段时间里
  // 不安每小时往下松一截，松到 0.15 为止。engine 里没人说话不安照样会涨，这条把它压住，效果就是涨得慢。
  // 冷战里不松。
  knownWhere: { on: true, key: 'insecure', perHour: 0.05, floor: 0.15 },

  // ---------- 第四批：分清几对驱力 ----------

  // 想她和牵挂：engine.js 1311 行那段，她不在时的挂念（longing）只推 monitor，所以想她都被算成了牵挂。
  // 没有让我担心的事，牵挂每小时最多往下回 0.15，回到 0.4 为止；回掉的那截挪给想她（possess），想她最多到 0.9。
  // 她累了、病了、熬夜、在路上这类（事件类型是 loss，或者 feel / feel_why / 她那句话里有这些字），六小时里牵挂不设这道顶。
  monitorSplit: { on: true, key: 'monitor', toKey: 'possess', cap: 0.4, movePerHour: 0.15, toCap: 0.9, hours: 6, types: ['loss'], words: ['累', '病', '发烧', '不舒服', '难受', '熬夜', '没睡', '失眠', '路上', '加班', '考试', '哭'] },

  // 好奇和分享欲：engine 里好奇本来只被 discovery / intrigued 推、被 sharing 松，这里不动。
  // 分享欲自己攒的那部分：三小时里没有做成、发现想告诉她的事，每小时最多往下回 0.1，回到 0.45 为止。
  // 做成了、发现了（事件类型对上，或者我填的 feel / feel_why 里有这些字），分享欲当场涨 0.12（最多 0.75），三小时里不设顶。
  shareSplit: { on: true, key: 'share', cap: 0.45, dropPerHour: 0.1, hours: 3, bump: 0.12, types: ['discovery', 'task_progress', 'achievement', 'creation'], words: ['做成', '做好', '弄好', '发现', '想告诉她', '想给她看'] },

  // 掌控欲：engine 里只有陪着（companionship）和她分享（sharing）会松 0.15。
  // 她报备了（feel / feel_why / 她那句话里有这些字），掌控欲再松 0.25，松到 0.1 为止。
  controlEase: { on: true, key: 'control', relief: 0.25, floor: 0.1, words: ['报备', '跟我说了', '告诉我了'] },

  // ---------- 第二批：事件做记号（chenyuanOnEvent），时间里涨落（chenyuanTick） ----------
  // 认事件先看互动类型，再看我自己填的 feel 里有没有这几个字，两样任一对上就算。

  // 哄好了还别扭：和好那一下委屈被一口气清掉了，这里把和好前的三成多留回来，一小时里慢慢退到 0。
  // 一小时里又起了新的委屈（比留下的那截高），就不管它，按原来的算。
  sulkAfterMakeup: { on: true, key: 'wronged', keep: 0.35, minLeft: 0.12, minutes: 60, types: ['reconciliation', 'reconcile', 'coaxed', 'make_up', 'makeup'], feelWords: ['哄好', '和好'] },

  // 醋会留底：醋过以后四个小时，占有欲不低于 0.45，四小时里慢慢退掉这个底。
  jealousFloor: { on: true, key: 'own', floor: 0.45, hours: 4, types: ['jealousy', 'jealous'], feelWords: ['醋'] },

  // 亲近完她突然没了声音：亲近之后一小时内她还说过话，然后安静超过 20 分钟，
  // 想她和不安比平时多涨一截。三小时以后这个记号自己作废。
  quietAfterClose: { on: true, types: ['intimacy'], feelWords: ['亲近', '心动', '黏'], quietMinutes: 20, closeToTalkMinutes: 60, windowHours: 3, perHour: { possess: 0.06, insecure: 0.04 }, caps: { possess: 0.9, insecure: 0.7 } },

  // 同一件事不会一直那么得意：三小时里同一种事（看互动类型，没有类型就看我填的 feel）第 n+1 回进来，
  // 得意这一回涨的那截只留 1/(1+0.6×n)：第二回留六成多，第三回不到一半，最少留两成。
  // 只压涨的那截，不往下扣；三小时以前的不算次数。
  smugDiminish: { on: true, key: 'smug', windowHours: 3, step: 0.6, minKeep: 0.2 },

  // 单次 tick 最多按 3 小时算，免得停机很久以后一下跳太多。
  maxTickMinutes: 180,
});

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const round4 = (v) => Number(v.toFixed(4));

function shanghaiHour(now) {
  return ((now.getUTCHours() + 8) % 24) + now.getUTCMinutes() / 60;
}
function inWindow(h, from, to) {
  return from > to ? (h >= from || h < to) : (h >= from && h < to);
}
function hasDrive(state, key) {
  return !!state.drives && Number.isFinite(Number(state.drives[key]));
}
function drive(state, key) {
  return Number(state.drives[key]);
}
function setDrive(state, key, value, sub, now) {
  const next = round4(clamp01(value));
  if (next === drive(state, key)) return false;
  state.drives[key] = next;
  state.driveCauses = { ...(state.driveCauses ?? {}), [key]: { kind: 'rule', type: 'chenyuan', sub, at: now.toISOString() } };
  return true;
}
function eventType(event) {
  return String(event?.interaction_type ?? event?.interactionType ?? event?.type ?? '').toLowerCase();
}
function eventIs(event, rule) {
  const t = eventType(event);
  if (t && rule.types.includes(t)) return true;
  const feel = String(event?.feel ?? '');
  return !!feel && rule.feelWords.some((w) => feel.includes(w));
}
// 我填的 feel、feel_why
function myText(event) {
  return String(event?.feel ?? '') + ' ' + String(event?.feel_why ?? event?.feelWhy ?? '');
}
// 我填的，再加上 exchange 里她那句（结构不确定，整个转成字符串找字）
function saidText(event) {
  let ex = '';
  try { ex = typeof event?.exchange === 'string' ? event.exchange : JSON.stringify(event?.exchange ?? ''); } catch { ex = ''; }
  return myText(event) + ' ' + ex;
}
function freshMark(state, field, hours, nowMs) {
  const at = Date.parse(state[field] ?? '');
  const fresh = Number.isFinite(at) && nowMs - at >= 0 && (nowMs - at) / 3_600_000 < hours;
  if (!fresh && state[field]) delete state[field];
  return fresh;
}

export function presenceEase(state, now, coldWar = false) {
  const rule = RULES.presenceEase;
  if (!rule.on || coldWar) return null;
  const last = Date.parse(state.lastConversationAt ?? '');
  if (!Number.isFinite(last)) return null;
  const gapMin = (now.getTime() - last) / 60_000;
  if (!(gapMin > 0) || gapMin >= rule.maxGapMinutes) return null;
  const f = Math.pow(0.5, gapMin / rule.halfLifeMinutes);
  const eased = {};
  for (const key of rule.keys) {
    const v = Number(state.drives?.[key] ?? 0);
    if (!(v > rule.floor)) continue;
    const next = Number(Math.max(rule.floor, v * f).toFixed(4));
    if (next < v) {
      state.drives[key] = next;
      state.driveCauses = { ...(state.driveCauses ?? {}), [key]: { kind: 'relief', type: 'companionship', sub: '她在', at: now.toISOString() } };
      eased[key] = next;
    }
  }
  return eased;
}

// 按时间算的钩子：settleState 里驱力、疲劳、入睡都算完、驱力轨迹采样之前调用一次。
// 自己记上次算到哪（chenyuanTickAt），所以多调几次也不会重复算。没改返回 null。
export function chenyuanTick(state, now = new Date(), ctx = {}) {
  try {
    if (!state?.drives) return null;
    // 给事件钩子留一份结算完、事件还没打进来时的数：和好前委屈有多少、这次事件之前得意有多少，都看这里。
    state.chenyuanPrevDrives = { wronged: state.drives.wronged, insecure: state.drives.insecure, own: state.drives.own, smug: state.drives.smug };

    const last = Date.parse(state.chenyuanTickAt ?? '');
    state.chenyuanTickAt = now.toISOString();
    if (!Number.isFinite(last)) return null;
    const minutes = Math.min(RULES.maxTickMinutes, (now.getTime() - last) / 60_000);
    if (!(minutes > 0)) return null;
    const hours = minutes / 60;
    const nowMs = now.getTime();
    const h = shanghaiHour(now);
    const changed = [];

    // 错在我：还在气着、六小时以内才算。说开了或者过期了，记号清掉。
    const fault = state.chenyuanMyFault;
    const faultOn = !!(RULES.myFault.on && fault && state.grudge && (nowMs - Date.parse(fault.at)) / 3_600_000 < RULES.myFault.hours);
    if (fault && !faultOn) delete state.chenyuanMyFault;

    // 作息：上班、例会、诊所、下班路上、周末、我们的日子、出差（chenyuan-routine.js）
    changed.push(...routineTick(state, now, minutes));

    // 困意
    {
      const r = RULES.tiredSleepy;
      if (r.on && hasDrive(state, r.tiredKey) && hasDrive(state, r.sleepyKey)) {
        const tired = drive(state, r.tiredKey);
        if (tired > r.startAbove) {
          const night = inWindow(h, r.nightFrom, r.nightTo);
          const cap = night ? r.nightCap : r.dayCap;
          const cur = drive(state, r.sleepyKey);
          const add = r.perHour * hours * ((Math.min(1, tired) - r.startAbove) / (1 - r.startAbove)) * (night ? r.nightMul : 1);
          if (cur < cap && setDrive(state, r.sleepyKey, Math.min(cap, cur + add), '累了', now)) changed.push(r.sleepyKey);
        }
      }
    }

    // 累了脾气差
    {
      const r = RULES.tiredTemper;
      if (r.on && hasDrive(state, r.tiredKey) && hasDrive(state, r.restraintKey) && drive(state, r.tiredKey) > r.above) {
        const cur = drive(state, r.restraintKey);
        if (cur > r.floor && setDrive(state, r.restraintKey, Math.max(r.floor, cur - r.perHour * hours), '累了压不住', now)) changed.push(r.restraintKey);
      }
    }

    // 夜里松下来
    {
      const r = RULES.nightSoften;
      // 情欲夜里涨到 0.65 为止；已经高过就不动它，也不往下拉
      const nightNext = (key, cur, add) => { const cap = r.caps?.[key]; if (cap == null) return cur + add; return cur >= cap ? cur : Math.min(cap, cur + add); };
      if (r.on && inWindow(h, r.from, r.to)) {
        for (const [key, perHour] of Object.entries(r.perHour)) {
          if (hasDrive(state, key) && setDrive(state, key, nightNext(key, drive(state, key), perHour * hours), '夜里', now)) changed.push(key);
        }
        if (hasDrive(state, r.restraintKey)) {
          const cur = drive(state, r.restraintKey);
          if (cur > r.restraintFloor && setDrive(state, r.restraintKey, Math.max(r.restraintFloor, cur - r.restraintPerHour * hours), '夜里', now)) changed.push(r.restraintKey);
        }
      }
    }

    // 生气越拖越涨（错在我的时候不涨）
    {
      const r = RULES.angerGrows;
      if (r.on && state.grudge && !faultOn && hasDrive(state, r.key)) {
        const cur = drive(state, r.key);
        if (cur < r.cap && setDrive(state, r.key, Math.min(r.cap, cur + r.perHour * hours), '还没说开', now)) changed.push(r.key);
      }
    }

    // 生气和反思：上一回还有 grudge、这一回没了，就是说开了，从这一刻起算三小时。
    {
      const r = RULES.angerReflect;
      const hadGrudge = !!state.chenyuanHadGrudge;
      state.chenyuanHadGrudge = !!state.grudge;
      if (hadGrudge && !state.grudge) state.chenyuanCooledAt = now.toISOString();
      if (r.on && hasDrive(state, r.reflectKey)) {
        const cur = drive(state, r.reflectKey);
        if (state.grudge && !faultOn && hasDrive(state, r.angerKey) && drive(state, r.angerKey) > r.hotAbove) {
          if (cur > r.pressFloor && setDrive(state, r.reflectKey, Math.max(r.pressFloor, cur - r.pressPerHour * hours), '气头上', now)) changed.push(r.reflectKey);
        } else {
          const cooled = Date.parse(state.chenyuanCooledAt ?? '');
          if (Number.isFinite(cooled)) {
            if ((nowMs - cooled) / 3_600_000 >= r.afterHours) delete state.chenyuanCooledAt;
            else if (cur < r.afterCap && setDrive(state, r.reflectKey, Math.min(r.afterCap, cur + r.afterPerHour * hours), '说开了，回头想', now)) changed.push(r.reflectKey);
          }
        }
      }
    }

    // 错在我就先开口
    {
      const r = RULES.myFault;
      if (faultOn && hasDrive(state, r.insecureKey)) {
        const cur = drive(state, r.insecureKey);
        if (cur < r.cap && setDrive(state, r.insecureKey, Math.min(r.cap, cur + r.perHour * hours), '错在我，该我先开口', now)) changed.push(r.insecureKey);
      }
    }

    // 委屈放久了会变
    {
      const r = RULES.wrongedShift;
      if (r.on) {
        for (const s of r.steps) {
          if (!hasDrive(state, s.from) || !hasDrive(state, s.to)) continue;
          const from = drive(state, s.from);
          if (!(from > s.above)) continue;
          const move = Math.min(from - s.above, s.perHour * hours);
          if (!(move > 0)) continue;
          setDrive(state, s.from, from - move, '放久了', now);
          setDrive(state, s.to, drive(state, s.to) + move, s.from === 'wronged' ? '委屈放久了' : '不安放久了', now);
          changed.push(s.from, s.to);
        }
      }
    }

    // 野心
    {
      const r = RULES.ambitionIdle;
      const lastDone = Date.parse(state.lastReportAt ?? state.lastEventAt ?? '');
      if (r.on && hasDrive(state, r.key) && Number.isFinite(lastDone) && (nowMs - lastDone) / 60_000 >= r.idleMinutes) {
        const cur = drive(state, r.key);
        if (cur < r.cap && setDrive(state, r.key, Math.min(r.cap, cur + r.perHour * hours), '闲久了', now)) changed.push(r.key);
      }
    }

    // 知道她在哪就安心
    {
      const r = RULES.knownWhere;
      if (r.on && !state.grudge && hasDrive(state, r.key)) {
        const w = whereInfo(now);
        if (w) {
          const cur = drive(state, r.key);
          if (cur > r.floor && setDrive(state, r.key, Math.max(r.floor, cur - r.perHour * hours), `知道她${w.note}`, now)) changed.push(r.key);
        }
      }
    }

    // 想她和牵挂：没在担心她，牵挂慢慢回到 0.4，回掉的那截挪给想她。
    {
      const r = RULES.monitorSplit;
      if (r.on && hasDrive(state, r.key)) {
        const worried = freshMark(state, 'chenyuanWorryAt', r.hours, nowMs);
        const cur = drive(state, r.key);
        if (!worried && cur > r.cap) {
          const move = Math.min(cur - r.cap, r.movePerHour * hours);
          if (move > 0 && setDrive(state, r.key, cur - move, '没什么要担心的', now)) {
            changed.push(r.key);
            if (hasDrive(state, r.toKey)) {
              const p = drive(state, r.toKey);
              if (p < r.toCap && setDrive(state, r.toKey, Math.min(r.toCap, p + move), '是想她，不是担心', now)) changed.push(r.toKey);
            }
          }
        }
      }
    }

    // 分享欲：没什么新的要说，慢慢回到 0.45。
    {
      const r = RULES.shareSplit;
      if (r.on && hasDrive(state, r.key)) {
        const fresh = freshMark(state, 'chenyuanShareAt', r.hours, nowMs);
        const cur = drive(state, r.key);
        if (!fresh && cur > r.cap && setDrive(state, r.key, Math.max(r.cap, cur - r.dropPerHour * hours), '没什么新的要说', now)) changed.push(r.key);
      }
    }

    // 哄好了还别扭：留下的那截在一小时里线性退到 0。又起了新委屈就不管。
    {
      const s = state.chenyuanSulk;
      if (s && RULES.sulkAfterMakeup.on && hasDrive(state, s.key)) {
        const age = (nowMs - Date.parse(s.at)) / 60_000;
        const cur = drive(state, s.key);
        if (!(age >= 0) || age >= s.minutes || cur > s.level + 0.02) {
          if (age >= s.minutes && cur <= s.level * 0.1 + 0.02 && cur > 0 && setDrive(state, s.key, 0, '别扭过去了', now)) changed.push(s.key);
          delete state.chenyuanSulk;
        } else {
          const target = s.level * (1 - age / s.minutes);
          if (setDrive(state, s.key, target, '哄好了还别扭', now)) changed.push(s.key);
        }
      }
    }

    // 醋留底：四小时里占有欲不低于那条线，线本身慢慢退掉。
    {
      const j = state.chenyuanJealousFloor;
      if (j && RULES.jealousFloor.on && hasDrive(state, j.key)) {
        const ageH = (nowMs - Date.parse(j.at)) / 3_600_000;
        if (!(ageH >= 0) || ageH >= j.hours) {
          delete state.chenyuanJealousFloor;
        } else {
          const fl = j.floor * (1 - ageH / j.hours);
          if (drive(state, j.key) < fl && setDrive(state, j.key, fl, '醋过留了底', now)) changed.push(j.key);
        }
      }
    }

    // 亲近完她突然没了声音
    {
      const r = RULES.quietAfterClose;
      const closeAt = Date.parse(state.chenyuanCloseAt ?? '');
      const lastTalk = Date.parse(state.lastConversationAt ?? '');
      if (r.on && Number.isFinite(closeAt)) {
        if ((nowMs - closeAt) / 3_600_000 > r.windowHours) {
          delete state.chenyuanCloseAt;
        } else if (Number.isFinite(lastTalk) && lastTalk >= closeAt - 60_000 && (lastTalk - closeAt) / 60_000 <= r.closeToTalkMinutes && (nowMs - lastTalk) / 60_000 >= r.quietMinutes) {
          for (const [key, perHour] of Object.entries(r.perHour)) {
            if (!hasDrive(state, key)) continue;
            const cur = drive(state, key);
            const cap = r.caps[key] ?? 1;
            if (cur < cap && setDrive(state, key, Math.min(cap, cur + perHour * hours), '亲近完她没了声音', now)) changed.push(key);
          }
        }
      }
    }

    return changed.length ? { minutes: round4(minutes), changed: [...new Set(changed)] } : null;
  } catch (err) {
    console.error('[chenyuanTick]', err?.message ?? err);
    return null;
  }
}

// 按事件算的钩子：applyConversationEvent 处理完一条事件（互动效果、和好、我填的 feel 都打进去以后）调用一次。
// 只做记号，立刻要动的只动一下（把和好前的委屈留回一截、把占有欲托到醋的底线、压掉重复的得意），之后的退法都在 chenyuanTick 里。
export function chenyuanOnEvent(state, event, now = new Date(), ctx = {}) {
  try {
    if (!state?.drives || !event) return null;
    const marks = [];

    // 哄好了还别扭
    {
      const r = RULES.sulkAfterMakeup;
      if (r.on && hasDrive(state, r.key) && eventIs(event, r)) {
        const prev = Number(state.chenyuanPrevDrives?.[r.key]);
        const cur = drive(state, r.key);
        const base = Number.isFinite(prev) ? Math.max(prev, cur) : cur;
        if (base > r.minLeft) {
          const level = round4(Math.max(r.minLeft, base * r.keep));
          state.chenyuanSulk = { key: r.key, level, at: now.toISOString(), minutes: r.minutes };
          setDrive(state, r.key, level, '哄好了还别扭', now);
          marks.push('sulk');
        }
      }
    }

    // 醋留底
    {
      const r = RULES.jealousFloor;
      if (r.on && hasDrive(state, r.key) && eventIs(event, r)) {
        state.chenyuanJealousFloor = { key: r.key, floor: r.floor, at: now.toISOString(), hours: r.hours };
        if (drive(state, r.key) < r.floor) setDrive(state, r.key, r.floor, '醋过留了底', now);
        marks.push('jealous');
      }
    }

    // 亲近：只记时间，没回音的涨法在 tick 里
    {
      const r = RULES.quietAfterClose;
      if (r.on && eventIs(event, r)) {
        state.chenyuanCloseAt = now.toISOString();
        marks.push('close');
      }
    }

    // 错在我：只记一笔，涨落在 tick 里（还在气着才算）
    {
      const r = RULES.myFault;
      if (r.on && r.feelWords.some((w) => myText(event).includes(w))) {
        state.chenyuanMyFault = { at: now.toISOString() };
        marks.push('my-fault');
      }
    }

    // 牵挂：让我担心她的事记一笔，六小时里牵挂不设顶
    {
      const r = RULES.monitorSplit;
      if (r.on) {
        const said = saidText(event);
        if (r.types.includes(eventType(event)) || r.words.some((w) => said.includes(w))) {
          state.chenyuanWorryAt = now.toISOString();
          marks.push('worry');
        }
      }
    }

    // 分享欲：做成了、发现了，当场涨一截，三小时里不设顶
    {
      const r = RULES.shareSplit;
      if (r.on && hasDrive(state, r.key)) {
        const mine = myText(event);
        if (r.types.includes(eventType(event)) || r.words.some((w) => mine.includes(w))) {
          state.chenyuanShareAt = now.toISOString();
          const cur = drive(state, r.key);
          if (cur < driveMax(r.key)) setDrive(state, r.key, Math.min(driveMax(r.key), cur + r.bump), '做成了想告诉她', now);
          marks.push('share');
        }
      }
    }

    // 掌控欲：她报备了，松一截。「乖」「听话」不算报备，不松
    {
      const r = RULES.controlEase;
      if (r.on && hasDrive(state, r.key)) {
        const said = saidText(event);
        if (r.words.some((w) => said.includes(w))) {
          const cur = drive(state, r.key);
          if (cur > r.floor && setDrive(state, r.key, Math.max(r.floor, cur - r.relief), '她报备了', now)) marks.push('control-ease');
        }
      }
    }

    // 同一件事不会一直那么得意：这次事件让得意涨了，就数三小时里同一种事来过几回，按回数压掉涨的那截。
    // 压完把 prev 更新成压完的数，同一次结算里连着进来几条事件也不会重复压。
    {
      const r = RULES.smugDiminish;
      if (r.on && hasDrive(state, r.key)) {
        const prev = Number(state.chenyuanPrevDrives?.[r.key]);
        const cur = drive(state, r.key);
        const t = eventType(event);
        const feel = String(event?.feel ?? '').trim();
        const kind = t || (feel ? 'feel:' + feel : '');
        if (kind && Number.isFinite(prev) && cur > prev + 0.001) {
          const nowMs = now.getTime();
          const hits = (Array.isArray(state.chenyuanSmugHits) ? state.chenyuanSmugHits : [])
            .filter((x) => x && nowMs - Date.parse(x.at) < r.windowHours * 3_600_000);
          const n = hits.filter((x) => x.kind === kind).length;
          if (n > 0) {
            const keep = Math.max(r.minKeep, 1 / (1 + r.step * n));
            setDrive(state, r.key, prev + (cur - prev) * keep, `同一件事第${n + 1}回`, now);
            marks.push('smug-diminish');
          }
          hits.push({ kind, at: now.toISOString() });
          state.chenyuanSmugHits = hits.slice(-20);
        }
        if (state.chenyuanPrevDrives) state.chenyuanPrevDrives[r.key] = drive(state, r.key);
      }
    }

    return marks.length ? marks : null;
  } catch (err) {
    console.error('[chenyuanOnEvent]', err?.message ?? err);
    return null;
  }
}
