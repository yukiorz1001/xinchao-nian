// 沉渊 12-09：「在想」我自己写。
// xinchao_event 带 thought（一句话）时存进 state.emotion.lastThought，thinking.js 6 小时内优先显示它。
// 不改坐标、不动驱力、不占互动名额。
export const THOUGHT_MAX = 80;

export function applySelfThought(state, thought, now = new Date()) {
  const text = String(thought ?? '').replace(/\s+/g, ' ').trim().slice(0, THOUGHT_MAX);
  if (!text || !state) return false;
  if (!state.emotion || typeof state.emotion !== 'object') state.emotion = {};
  state.emotion.lastThought = text;
  state.emotion.lastThoughtAt = new Date(now).toISOString();
  return true;
}

// 给工具说明用的那一段 schema
export const THOUGHT_PROPERTY = Object.freeze({
  type: 'string',
  maxLength: THOUGHT_MAX,
  description: '可选：此刻心里在想什么，一句话，我自己写。小屋「在想」6 小时内显示这句，不再拿驱力来由顶上去。',
});
