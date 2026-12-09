'use strict';
// 共读书库 · 前端。所有请求都用相对路径，挂在 /read/ 下也能用。
(function () {
var $ = function (s, r) { return (r || document).querySelector(s); };
var app = $('#app'), de = document.documentElement;
var S = { theme: 'auto', mode: 'page', fs: 18, lh: 1.85, serif: false, sepia: false, wall: {} };
try { Object.assign(S, JSON.parse(localStorage.getItem('rdS') || '{}')); } catch (e) {}
var view = 'lib', cur = null, saveT = 0;

function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function api(p, o) {
  return fetch('api/' + p, Object.assign({ credentials: 'same-origin' }, o || {})).then(function (r) {
    if (r.status === 401) { login(); throw new Error('401'); }
    return r.json();
  });
}
function post(p, d) { return api(p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }); }
function toast(t) { var e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(function () { e.classList.remove('on'); }, 2200); }
function keep() {
  localStorage.setItem('rdS', JSON.stringify(S));
  clearTimeout(saveT); saveT = setTimeout(function () { post('settings', S).catch(function () {}); }, 600);
}
var I = {
  plus: '<path d="M12 5v14M5 12h14"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  back: '<path d="M15 18l-6-6 6-6"/>', list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  aa: '<path d="M4 19l5-14 5 14M6 14h6M15 19l3-8 3 8M16 16.5h4"/>', moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  note: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'
};
function ic(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + I[n] + '</svg>'; }
function hue(t) { var h = 0; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 360; return h; }
function cover(t) { var h = hue(t); return '<div class="cover" style="background:linear-gradient(150deg,hsl(' + h + ',55%,72%),hsl(' + (h + 40) % 360 + ',45%,52%))">' + esc(t.slice(0, 1)) + '</div>'; }

// ---------- 日夜与壁纸 ----------
var mq = matchMedia('(prefers-color-scheme: dark)');
function night() { return S.theme === 'night' || (S.theme === 'auto' && mq.matches); }
function paint() {
  var n = night();
  de.classList.toggle('night', n);
  de.classList.toggle('paper-sepia', !!S.sepia);
  de.style.setProperty('--fs', S.fs + 'px');
  de.style.setProperty('--lh', S.lh);
  de.style.setProperty('--fbody', S.serif ? 'var(--serif)' : 'var(--font)');
  var meta = $('meta[name=theme-color]'); if (meta) meta.content = n ? '#000000' : '#f2f2f7';
  var slot = (view === 'read' ? 'read' : 'lib') + '-' + (n ? 'night' : 'day');
  var w = S.wall[slot], el = $('#wall');
  if (w && w.v) {
    var url = 'api/wall/' + slot + '?v=' + w.v;
    if (el.dataset.u !== url) { el.style.backgroundImage = 'url("' + url + '")'; el.dataset.u = url; }
    el.classList.add('on'); de.classList.add('haswall');
    de.style.setProperty('--blur', (w.blur || 0) + 'px');
    de.style.setProperty('--dimv', (w.dim || 0) / 100);
    de.style.setProperty('--paperv', (w.paper == null ? 86 : w.paper) / 100);
  } else {
    el.classList.remove('on'); de.classList.remove('haswall'); de.style.setProperty('--dimv', 0);
  }
}
mq.addEventListener && mq.addEventListener('change', paint);

// ---------- 弹层 ----------
function sheet(html, onMount) {
  $('#sheetBody').innerHTML = html;
  $('#scrim').classList.add('on'); $('#sheet').classList.add('on');
  if (onMount) onMount($('#sheetBody'));
}
function closeSheet() { $('#scrim').classList.remove('on'); $('#sheet').classList.remove('on'); }
$('#scrim').onclick = closeSheet;
function seg(key, opts) {
  return '<div class="seg" data-k="' + key + '">' + opts.map(function (o) {
    return '<button data-v="' + o[0] + '" class="' + (String(S[key]) === String(o[0]) ? 'on' : '') + '">' + o[1] + '</button>';
  }).join('') + '</div>';
}
function wireSeg(root, after) {
  root.querySelectorAll('.seg').forEach(function (g) {
    g.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var v = b.dataset.v; S[g.dataset.k] = v === 'true' ? true : v === 'false' ? false : v;
      g.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
      keep(); paint(); if (after) after(g.dataset.k);
    };
  });
}

// ---------- 登录 ----------
function login() {
  view = 'login'; paint();
  app.innerHTML = '<div class="view login"><form class="box glass"><div style="font-size:22px;font-weight:700">共读</div><div style="color:var(--sub);font-size:14px;margin-top:4px">和小屋是同一个口令</div><input type="password" autocomplete="current-password" placeholder="口令" aria-label="口令"><button class="pill glass" type="submit">进去</button></form></div>';
  var f = $('form', app);
  f.onsubmit = function (e) {
    e.preventDefault();
    fetch('api/login', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pass: $('input', f).value }) })
      .then(function (r) { return r.json(); }).then(function (d) { if (d.ok) boot(); else toast(d.error || '口令不对'); });
  };
}

// ---------- 书库 ----------
function pct(b) { var p = b.progress; return p && b.count ? Math.min(100, Math.round((p.ch + (p.pos || 0)) / b.count * 100)) : 0; }
function library() {
  view = 'lib'; cur = null; paint();
  api('books').then(function (books) {
    var h = '<div class="view lib"><div class="top"><h1>书库</h1><div class="acts"><button class="gbtn glass" id="set" aria-label="设置">' + ic('gear') + '</button><button class="gbtn glass" id="add" aria-label="导入书">' + ic('plus') + '</button></div></div>';
    var last = books.filter(function (b) { return b.progress; })[0];
    if (last) {
      h += '<div class="sec">继续读</div><button class="cont glass" data-s="' + last.slug + '" style="width:100%;text-align:left">' + cover(last.title) +
        '<div style="flex:1;min-width:0"><div class="t">' + esc(last.title) + '</div><div class="s">第 ' + (last.progress.ch + 1) + ' / ' + last.count + ' 章 · ' + pct(last) + '%</div><div class="bar"><i style="width:' + pct(last) + '%"></i></div></div></button>';
    }
    if (!books.length) {
      h += '<div class="empty"><b>书架还是空的</b>点右上角 ＋ 导入 txt 或 md<br><button class="pill glass" id="add2">' + ic('plus') + '导入第一本</button></div>';
    } else {
      h += '<div class="sec">全部 · ' + books.length + '</div><div class="shelf">' + books.map(function (b) {
        return '<button class="book" data-s="' + b.slug + '">' + cover(b.title) + '<div class="t">' + esc(b.title) + '</div><div class="s">' + (b.progress ? pct(b) + '%' : '未读') + (b.annos ? ' · ' + b.annos + ' 条批注' : '') + '</div></button>';
      }).join('') + '</div>';
    }
    app.innerHTML = h + '</div>';
    app.querySelectorAll('[data-s]').forEach(function (b) { b.onclick = function () { open(b.dataset.s); }; });
    [$('#add'), $('#add2')].forEach(function (b) { if (b) b.onclick = function () { $('#bookFile').click(); }; });
    $('#set').onclick = settings;
  }).catch(function (e) { if (e.message !== '401') toast('书库连不上'); });
}
$('#bookFile').onchange = function () {
  var f = this.files[0]; this.value = ''; if (!f) return;
  toast('正在导入「' + f.name + '」…');
  api('upload', { method: 'POST', headers: { 'X-Filename': encodeURIComponent(f.name) }, body: f }).then(function (d) {
    if (d.ok) { toast('导好了 · ' + d.count + ' 章'); library(); } else toast(d.error || '导入失败');
  }).catch(function () { toast('导入失败'); });
};

// ---------- 设置与壁纸 ----------
var wallSlot = '';
function settings() {
  var slots = [['lib-day', '书库 · 日间'], ['lib-night', '书库 · 夜间'], ['read-day', '阅读 · 日间'], ['read-night', '阅读 · 夜间']];
  sheet('<h3>设置</h3><div class="group"><div class="row"><span class="k">外观</span>' + seg('theme', [['auto', '跟系统'], ['day', '日间'], ['night', '夜间']]) + '</div></div>' +
    '<div class="sec" style="margin-top:4px">壁纸</div><div class="group">' + slots.map(function (s) {
      var w = S.wall[s[0]];
      return '<button class="row" data-w="' + s[0] + '"><span class="k">' + s[1] + '</span><span class="v">' + (w && w.v ? '已设 ›' : '无 ›') + '</span></button>';
    }).join('') + '</div>', function (r) {
      wireSeg(r);
      r.querySelectorAll('[data-w]').forEach(function (b) { b.onclick = function () { wallEdit(b.dataset.w); }; });
    });
}
function wallEdit(slot) {
  var w = S.wall[slot] || {};
  var sl = function (k, label, max, def) { return '<div class="row" style="display:block"><div class="k" style="margin-bottom:6px">' + label + '</div><input type="range" min="0" max="' + max + '" value="' + (w[k] == null ? def : w[k]) + '" data-k="' + k + '"></div>'; };
  sheet('<h3>壁纸</h3><div class="group"><button class="row" id="pick"><span class="k">' + (w.v ? '换一张' : '从相册或文件选') + '</span><span class="v">›</span></button>' +
    (w.v ? '<button class="row" id="del"><span class="k" style="color:#ff3b30">去掉壁纸</span></button>' : '') + '</div>' +
    (w.v ? '<div class="group">' + sl('blur', '模糊', 40, 0) + sl('dim', '压暗', 80, 0) + (slot.indexOf('read') === 0 ? sl('paper', '正文底色浓度', 100, 86) : '') + '</div>' : ''), function (r) {
      $('#pick', r).onclick = function () { wallSlot = slot; $('#wallFile').click(); };
      var d = $('#del', r); if (d) d.onclick = function () { api('wall/' + slot, { method: 'DELETE' }).then(function () { delete S.wall[slot]; keep(); paint(); settings(); }); };
      r.querySelectorAll('input[type=range]').forEach(function (x) {
        x.oninput = function () { (S.wall[slot] = S.wall[slot] || {})[x.dataset.k] = +x.value; paint(); };
        x.onchange = keep;
      });
    });
}
$('#wallFile').onchange = function () {
  var f = this.files[0]; this.value = ''; if (!f || !wallSlot) return;
  if (f.size > 8 * 1024 * 1024) return toast('图片超过 8MB 了');
  api('wall/' + wallSlot, { method: 'POST', body: f }).then(function (d) {
    if (!d.ok) return toast(d.error || '传不上去');
    var w = S.wall[wallSlot] = S.wall[wallSlot] || {}; w.v = Date.now(); keep(); paint(); wallEdit(wallSlot);
  });
};

// ---------- 阅读 ----------
function open(slug) {
  api('books/' + slug).then(function (m) {
    cur = { slug: slug, meta: m, ch: m.progress ? m.progress.ch : 0, pos: m.progress ? m.progress.pos : 0 };
    view = 'read'; paint(); chapter(cur.ch, cur.pos);
  });
}
function marked(text, annos) {
  var paras = text.split('\n'), off = 0, out = [];
  paras.forEach(function (p) {
    var s = off, e = off + p.length; off = e + 1;
    if (!p.trim()) return;
    var rs = annos.filter(function (a) { return a.end > s && a.start < e && a.end > a.start; }).sort(function (a, b) { return a.start - b.start; });
    var h = '', i = s;
    rs.forEach(function (a) {
      var a0 = Math.max(a.start, i), a1 = Math.min(a.end, e); if (a1 <= a0) return;
      h += esc(text.slice(i, a0)) + '<mark class="' + (a.who === 'me' ? 'm' : 'h') + '" data-a="' + a.id + '">' + esc(text.slice(a0, a1)) + '</mark>'; i = a1;
    });
    out.push('<p data-o="' + s + '">' + h + esc(text.slice(i, e)) + '</p>');
  });
  return out.join('');
}
function chapter(i, pos) {
  api('books/' + cur.slug + '/' + i).then(function (c) {
    cur.ch = i; cur.data = c; cur.page = 0;
    var paged = S.mode === 'page';
    app.innerHTML = '<div class="view reader ' + (paged ? 'paged' : 'scroll') + '"><div class="hud t">' + esc(c.title) + '</div><div class="page"><div class="clip"><div class="txt"><h2>' + esc(c.title) + '</h2>' + marked(c.text, c.annos) + '</div></div>' +
      (paged ? '' : '<button class="pill glass" id="next" style="display:flex;margin:24px auto 40px">' + (i + 1 < cur.meta.chapters.length ? '下一章' : '读完了') + '</button>') +
      '</div><div class="hud b" id="pg"></div></div>' + toolbar();
    var v = $('.reader', app);
    wireTb();
    if (paged) { layout(); go(Math.round((pos || 0) * (cur.pages - 1))); }
    else {
      v.scrollTop = (pos || 0) * (v.scrollHeight - v.clientHeight);
      v.onscroll = function () { var p = v.scrollTop / Math.max(1, v.scrollHeight - v.clientHeight); $('#pg').textContent = Math.round(p * 100) + '%'; remember(p); };
      $('#next').onclick = function () { if (i + 1 < cur.meta.chapters.length) chapter(i + 1, 0); else library(); };
    }
    gestures(v, paged);
  });
}
function layout() {
  var clip = $('.clip', app), txt = $('.txt', app);
  cur.w = clip.clientWidth; de.style.setProperty('--colw', cur.w + 'px');
  cur.pages = Math.max(1, Math.round((txt.scrollWidth + 48) / (cur.w + 48)));
}
function go(p) {
  cur.page = Math.max(0, Math.min(cur.pages - 1, p));
  $('.txt', app).style.transform = 'translateX(' + (-cur.page * (cur.w + 48)) + 'px)';
  $('#pg').textContent = (cur.page + 1) + ' / ' + cur.pages;
  remember(cur.pages > 1 ? cur.page / (cur.pages - 1) : 0);
}
function flip(d) {
  if (cur.page + d >= cur.pages) { if (cur.ch + 1 < cur.meta.chapters.length) chapter(cur.ch + 1, 0); else toast('读完了'); }
  else if (cur.page + d < 0) { if (cur.ch > 0) chapter(cur.ch - 1, 1); }
  else go(cur.page + d);
}
var remT = 0;
function remember(p) {
  cur.pos = p; clearTimeout(remT);
  remT = setTimeout(function () { post('progress', { slug: cur.slug, ch: cur.ch, pos: +p.toFixed(4) }).catch(function () {}); }, 800);
}
addEventListener('resize', function () { if (view === 'read' && S.mode === 'page' && cur && cur.pages) { var r = cur.pages > 1 ? cur.page / (cur.pages - 1) : 0; layout(); go(Math.round(r * (cur.pages - 1))); } });

function toolbar() {
  return '<div class="tb top glass"><button class="gbtn" data-t="back" aria-label="回书库">' + ic('back') + '</button></div>' +
    '<div class="tb bot glass"><button class="gbtn" data-t="toc" aria-label="目录">' + ic('list') + '</button><button class="gbtn" data-t="aa" aria-label="字号与翻页">' + ic('aa') + '</button><button class="gbtn" data-t="notes" aria-label="批注">' + ic('note') + '</button><button class="gbtn" data-t="moon" aria-label="日夜">' + ic('moon') + '</button></div>';
}
function tb(on) { app.querySelectorAll('.tb').forEach(function (t) { t.classList.toggle('on', on == null ? !t.classList.contains('on') : on); }); }
function wireTb() {
  app.querySelectorAll('[data-t]').forEach(function (b) {
    b.onclick = function (e) {
      e.stopPropagation(); var t = b.dataset.t;
      if (t === 'back') library();
      else if (t === 'toc') toc();
      else if (t === 'aa') typeset();
      else if (t === 'notes') notes();
      else if (t === 'moon') { S.theme = night() ? 'day' : 'night'; keep(); paint(); }
    };
  });
}
function gestures(v, paged) {
  var x0 = 0, y0 = 0, t0 = 0;
  v.addEventListener('touchstart', function (e) { var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); }, { passive: true });
  v.addEventListener('touchend', function (e) {
    if (!paged || String(getSelection())) return;
    var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) && Date.now() - t0 < 600) { tb(false); flip(dx < 0 ? 1 : -1); }
  }, { passive: true });
  v.addEventListener('click', function (e) {
    if (String(getSelection())) return;
    var m = e.target.closest('mark'); if (m) return thread(m.dataset.a);
    var w = innerWidth, x = e.clientX;
    if (paged && x < w * 0.28) { tb(false); flip(-1); }
    else if (paged && x > w * 0.72) { tb(false); flip(1); }
    else tb();
  });
}
function toc() {
  sheet('<h3>目录</h3><div class="group toc">' + cur.meta.chapters.map(function (t, i) {
    return '<button class="row' + (i === cur.ch ? ' cur' : '') + '" data-c="' + i + '"><span class="k">' + esc(t) + '</span></button>';
  }).join('') + '</div>', function (r) {
    r.onclick = function (e) { var b = e.target.closest('[data-c]'); if (b) { closeSheet(); tb(false); chapter(+b.dataset.c, 0); } };
    var c = $('.cur', r); if (c) c.scrollIntoView({ block: 'center' });
  });
}
function typeset() {
  sheet('<h3>阅读</h3><div class="group"><div class="row" style="display:block"><div class="k" style="margin-bottom:6px">字号 <span class="v" id="fsv">' + S.fs + '</span></div><input type="range" min="14" max="26" value="' + S.fs + '" id="fs"></div>' +
    '<div class="row" style="display:block"><div class="k" style="margin-bottom:6px">行距</div><input type="range" min="14" max="24" value="' + Math.round(S.lh * 10) + '" id="lh"></div></div>' +
    '<div class="group"><div class="row"><span class="k">翻页</span>' + seg('mode', [['page', '左右翻'], ['scroll', '上下滚']]) + '</div>' +
    '<div class="row"><span class="k">字体</span>' + seg('serif', [[false, '系统'], [true, '宋体']]) + '</div>' +
    '<div class="row"><span class="k">纸色</span>' + seg('sepia', [[false, '白'], [true, '纸']]) + '</div></div>', function (r) {
      var re = function () { if (S.mode === 'page') { var p = cur.pages > 1 ? cur.page / (cur.pages - 1) : 0; layout(); go(Math.round(p * (cur.pages - 1))); } };
      $('#fs', r).oninput = function () { S.fs = +this.value; $('#fsv', r).textContent = S.fs; paint(); re(); };
      $('#lh', r).oninput = function () { S.lh = this.value / 10; paint(); re(); };
      $('#fs', r).onchange = $('#lh', r).onchange = keep;
      wireSeg(r, function (k) { if (k === 'mode') { closeSheet(); chapter(cur.ch, cur.pos); } else re(); });
    });
}

// ---------- 划线与批注 ----------
function offsetIn(p, node, o) { var r = document.createRange(); r.setStart(p, 0); r.setEnd(node, o); return +p.dataset.o + r.toString().length; }
var selT = 0;
document.addEventListener('selectionchange', function () {
  clearTimeout(selT);
  selT = setTimeout(function () {
    var s = getSelection(); var old = $('#hl'); if (old) old.remove();
    if (view !== 'read' || !s.rangeCount || s.isCollapsed) return;
    var r = s.getRangeAt(0), pa = r.startContainer.parentElement && r.startContainer.parentElement.closest('p[data-o]'), pb = r.endContainer.parentElement && r.endContainer.parentElement.closest('p[data-o]');
    if (!pa || !pb) return;
    var a = offsetIn(pa, r.startContainer, r.startOffset), b = offsetIn(pb, r.endContainer, r.endOffset);
    if (b <= a) return;
    var box = r.getBoundingClientRect(), btn = document.createElement('button');
    btn.id = 'hl'; btn.className = 'pill glass'; btn.textContent = '划线 · 写想法';
    btn.style.cssText = 'position:fixed;z-index:6;margin:0;left:50%;transform:translateX(-50%);top:' + Math.max(60, box.top - 56) + 'px';
    btn.onclick = function () { var q = cur.data.text.slice(a, b); s.removeAllRanges(); btn.remove(); compose(a, b, q); };
    document.body.appendChild(btn);
  }, 350);
});
function compose(a, b, q) {
  sheet('<h3>划下这句</h3><div class="group"><div class="row" style="display:block;border-left:3px solid var(--her)">' + esc(q) + '</div></div><div class="group"><textarea id="nt" rows="4" placeholder="想说什么（可以不写）" style="width:100%;border:0;background:none;color:var(--ink);font:inherit;padding:12px 14px;resize:none"></textarea></div><button class="pill glass" id="ok" style="width:100%;justify-content:center;margin-top:0">划线</button>', function (r) {
    $('#ok', r).onclick = function () {
      post('annos/' + cur.slug, { ch: cur.ch, start: a, end: b, anchor: q, note: $('#nt', r).value }).then(function (d) {
        if (!d.ok) return toast(d.error || '没存上');
        cur.data.annos.push(d.anno); closeSheet(); rerender();
      });
    };
  });
}
function rerender() {
  var txt = $('.txt', app); if (!txt) return;
  txt.innerHTML = '<h2>' + esc(cur.data.title) + '</h2>' + marked(cur.data.text, cur.data.annos);
  if (S.mode === 'page') { var p = cur.page; layout(); go(p); }
}
function card(a) {
  var me = a.who === 'me';
  return '<div class="row" style="display:block;border-left:3px solid var(' + (me ? '--me' : '--her') + ')"><div class="v" style="font-size:12px">' + (me ? '沉渊' + (a.feel ? ' · ' + esc(a.feel) + ' ' + '•'.repeat(a.strength || 1) : '') : '我') + ' · ' + esc(a.ts) + '</div>' +
    (a.note ? '<div style="margin-top:4px">' + esc(a.note) + '</div>' : '') + (me && a.why ? '<div class="v" style="font-size:13px;margin-top:4px">' + esc(a.why) + '</div>' : '') + '</div>';
}
function thread(id) {
  var all = cur.data.annos, a = all.filter(function (x) { return x.id === id; })[0]; if (!a) return;
  var root = a.replyTo ? all.filter(function (x) { return x.id === a.replyTo; })[0] || a : a;
  var replies = all.filter(function (x) { return x.replyTo === root.id; });
  sheet('<h3>这一句</h3><div class="group"><div class="row" style="display:block;font-family:var(--fbody)">「' + esc(root.anchor) + '」</div></div><div class="group">' + [root].concat(replies).map(card).join('') + '</div>' +
    (replies.length ? '' : '<div class="v" style="text-align:center;font-size:13px;color:var(--sub)">沉渊还没回这一句</div>') +
    (root.who === 'her' ? '<button class="row" id="rm" style="justify-content:center;color:#ff3b30;margin-top:10px">删掉这条划线</button>' : ''), function (r) {
      var d = $('#rm', r);
      if (d) d.onclick = function () {
        api('annos/' + cur.slug + '?id=' + root.id, { method: 'DELETE' }).then(function () {
          cur.data.annos = all.filter(function (x) { return x.id !== root.id; }); closeSheet(); rerender();
        });
      };
    });
}
function notes() {
  api('annos/' + cur.slug).then(function (all) {
    var roots = all.filter(function (a) { return !a.replyTo; });
    sheet('<h3>批注 · ' + roots.length + '</h3>' + (roots.length ? roots.map(function (a) {
      var n = all.filter(function (x) { return x.replyTo === a.id; }).length;
      return '<button class="group row" data-j="' + a.ch + '" style="display:block;border-left:3px solid var(' + (a.who === 'me' ? '--me' : '--her') + ')"><div class="v" style="font-size:12px">' + esc(cur.meta.chapters[a.ch] || '') + (n ? ' · 沉渊回了' : '') + '</div><div style="margin-top:4px">「' + esc(a.anchor.slice(0, 60)) + '」</div>' + (a.note ? '<div class="v" style="margin-top:4px">' + esc(a.note.slice(0, 80)) + '</div>' : '') + '</button>';
    }).join('') : '<div class="empty" style="padding:30px">长按正文选中一段，就能划线</div>'), function (r) {
      r.onclick = function (e) { var b = e.target.closest('[data-j]'); if (b) { closeSheet(); tb(false); chapter(+b.dataset.j, 0); } };
    });
  });
}

// ---------- 启动 ----------
function boot() {
  api('settings').then(function (s) { if (s && typeof s === 'object') { Object.assign(S, s); S.wall = S.wall || {}; localStorage.setItem('rdS', JSON.stringify(S)); } paint(); }).catch(function () {});
  library();
}
paint(); boot();
})();
