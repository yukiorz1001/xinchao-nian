#!/usr/bin/env python3
# 沉渊 12-09：把 thought 接到 xinchao_event 上。
# 只认文字锚点不认行号；两处都找到才一起写，跑两次也不会加两遍。原文件备份成 .bak-thought。
import pathlib, shutil, sys

SRC = pathlib.Path(__file__).resolve().parent.parent / 'src'
MARK = '// 沉渊 thought'


def load(name):
    p = SRC / name
    return p, p.read_text(encoding='utf-8').split('\n')


def indent_of(line):
    return line[:len(line) - len(line.lstrip())]


def find(name, lines, *needles):
    hits = [i for i, l in enumerate(lines) if all(n in l for n in needles)]
    if len(hits) != 1:
        sys.exit(f'{name} 里找 {needles} 命中 {len(hits)} 处，不是 1 处，什么都没改')
    return hits[0]


def ensure_comma(lines, i):
    s = lines[i].rstrip()
    if not s.endswith(','):
        lines[i] = s + ','


to_save = []

# engine.js：applySelfFeel 那句后面存 thought，顶上 import
p, L = load('engine.js')
if MARK in '\n'.join(L):
    print('engine.js 已经接过，跳过')
else:
    i = find('engine.js', L, 'if (event.feel)', 'applySelfFeel(')
    j = i
    while not L[j].rstrip().endswith(';'):
        j += 1
        if j - i > 6:
            sys.exit('engine.js 那句 applySelfFeel 找不到结尾，什么都没改')
    L.insert(j + 1, indent_of(L[i]) + 'if (event.thought) applySelfThought(state, event.thought, now); ' + MARK)
    k = 1 if L and L[0].startswith('#!') else 0
    L.insert(k, "import { applySelfThought } from './self-thought.js'; " + MARK)
    to_save.append((p, L))

# mcp-protocol.js：工具说明加 thought，参数传进 event
p, L = load('mcp-protocol.js')
if MARK in '\n'.join(L):
    print('mcp-protocol.js 已经接过，跳过')
else:
    i = find('mcp-protocol.js', L, 'feel_strength:', "type: 'integer'")
    ensure_comma(L, i)
    L.insert(i + 1, indent_of(L[i]) + "thought: { type: 'string', maxLength: 80, description: '可选：此刻心里在想什么，一句话，我自己写。小屋「在想」6 小时内显示这句。' }, " + MARK)
    m = find('mcp-protocol.js', L, 'feelStrength:', 'args.feel_strength')
    ensure_comma(L, m)
    L.insert(m + 1, indent_of(L[m]) + r"thought: String(args.thought ?? '').replace(/\s+/g, ' ').trim().slice(0, 80) || undefined, " + MARK)
    to_save.append((p, L))

for p, L in to_save:
    shutil.copy(p, str(p) + '.bak-thought')
    p.write_text('\n'.join(L), encoding='utf-8')
    print(f'{p.name} 接上了')

print('好了')
