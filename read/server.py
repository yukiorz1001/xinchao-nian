#!/usr/bin/env python3
# 共读书库 · 后端。只用 Python 标准库，不装依赖。
# 数据都在 READ_DATA（默认 ./data）：books/<slug>/meta.json + ch/000.txt…，annos.json；
# progress.json；settings.json；wall/<槽位>。批注 who=her 是她，who=me 是沉渊。
import json, os, re, time, uuid, hmac, threading, shutil
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, unquote, quote, parse_qs

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA = os.environ.get('READ_DATA', os.path.join(ROOT, 'data'))
BOOKS = os.path.join(DATA, 'books')
WALL = os.path.join(DATA, 'wall')
STATIC = os.path.join(ROOT, 'static')
PASS = os.environ.get('READ_PASSCODE', '')
PORT = int(os.environ.get('READ_PORT', '8090'))
MAX_BOOK = 50 * 1024 * 1024
MAX_IMG = 8 * 1024 * 1024
SLOTS = re.compile(r'^(lib|read)-(day|night)$')
SLUG = re.compile(r'^[0-9a-z-]{4,40}$')
LOCK = threading.Lock()
for _d in (BOOKS, WALL):
    os.makedirs(_d, exist_ok=True)


def load(path, default):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def save(path, data):
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)


def now():
    return time.strftime('%Y-%m-%d %H:%M')


# ---------- 导入 ----------
PUNCT = set('，。！？、；：“”‘’（）《》…—「」『』\u3000\n')


def _score(t):
    # GBK 和 Big5 互相能解开但会解成生僻字乱码；常用汉字和标点占比高的那个才对
    s = t[:4000]
    good = sum(1 for c in s if '\u4e00' <= c <= '\u9fff' or c.isascii() or c in PUNCT)
    return good / max(1, len(s))


def decode_text(raw):
    if raw.startswith(b'\xef\xbb\xbf'):
        return raw[3:].decode('utf-8', 'replace')
    if raw[:2] in (b'\xff\xfe', b'\xfe\xff'):
        return raw.decode('utf-16', 'replace')
    try:
        return raw.decode('utf-8')
    except UnicodeDecodeError:
        pass
    best, bs = None, -1.0
    for enc in ('gb18030', 'big5'):
        try:
            t = raw.decode(enc)
        except UnicodeDecodeError:
            continue
        sc = _score(t)
        if sc > bs:
            best, bs = t, sc
    return best if best is not None else raw.decode('utf-8', 'replace')


# 按顺序试，先有 3 处以上命中的那种就用它
PATTERNS = [
    r'^[ \t\u3000]*((?:第[ \t]*[0-9一二三四五六七八九十百千两〇零]+[ \t]*[章节回卷部集])[^\n]{0,40}'
    r'|(?:序章|序幕|楔子|引子|尾声|终章|后记|番外)[^\n]{0,40}'
    r'|(?:Chapter|CHAPTER)[ \t]+\d+[^\n]{0,40})[ \t]*$',
    r'^[ \t\u3000]*([一二三四五六七八九十百]+[ \t]*[、.．][^\n]{1,35}?)[ \t]*$',
]


def split_chapters(text):
    text = text.replace('\r\n', '\n').replace('\r', '\n')
    hits = None
    for p in PATTERNS:
        ms = list(re.finditer(p, text, re.M))
        if len(ms) >= 3:
            hits = ms
            break
    out = []
    if hits:
        head = text[:hits[0].start()].strip()
        if len(head) > 200:
            out.append(('开篇', head))
        for i, m in enumerate(hits):
            end = hits[i + 1].start() if i + 1 < len(hits) else len(text)
            out.append((m.group(1).strip()[:60], text[m.end():end].strip('\n')))
    else:
        buf, n = [], 0
        for para in text.split('\n'):
            buf.append(para)
            n += len(para)
            if n >= 6000:
                out.append(('第 %d 段' % (len(out) + 1), '\n'.join(buf).strip()))
                buf, n = [], 0
        rest = '\n'.join(buf).strip()
        if rest:
            out.append(('第 %d 段' % (len(out) + 1), rest))
    return out or [('全文', text.strip())]


def to_text(name, raw):
    ext = os.path.splitext(name)[1].lower()
    if ext in ('.txt', '.md', '.markdown', ''):
        return decode_text(raw)
    # epub / docx / html 在第五步接上
    raise ValueError('这个格式还没接上：' + (ext or '无后缀'))


def save_book(name, raw):
    title = os.path.splitext(os.path.basename(name))[0][:80] or '未命名'
    chapters = split_chapters(to_text(name, raw))
    slug = '%d-%s' % (int(time.time()), uuid.uuid4().hex[:4])
    d = os.path.join(BOOKS, slug, 'ch')
    os.makedirs(d)
    for i, (_, body) in enumerate(chapters):
        with open(os.path.join(d, '%03d.txt' % i), 'w', encoding='utf-8') as f:
            f.write(body)
    meta = {'title': title, 'chapters': [t for t, _ in chapters],
            'sizes': [len(b) for _, b in chapters], 'added': now(),
            'format': os.path.splitext(name)[1].lower().lstrip('.') or 'txt'}
    save(os.path.join(BOOKS, slug, 'meta.json'), meta)
    return slug, meta


def list_books():
    prog = load(os.path.join(DATA, 'progress.json'), {})
    out = []
    for slug in sorted(os.listdir(BOOKS), reverse=True):
        meta = load(os.path.join(BOOKS, slug, 'meta.json'), None)
        if not meta:
            continue
        annos = load(os.path.join(BOOKS, slug, 'annos.json'), [])
        out.append({'slug': slug, 'title': meta['title'], 'count': len(meta['chapters']),
                    'format': meta.get('format', 'txt'), 'added': meta.get('added'),
                    'progress': prog.get(slug), 'annos': len(annos)})
    out.sort(key=lambda b: -((b['progress'] or {}).get('ts') or 0))
    return out


# ---------- HTTP ----------
TYPES = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
         '.js': 'application/javascript; charset=utf-8', '.svg': 'image/svg+xml',
         '.png': 'image/png', '.json': 'application/json'}


def img_type(raw):
    if raw[:3] == b'\xff\xd8\xff':
        return 'image/jpeg'
    if raw[:8] == b'\x89PNG\r\n\x1a\n':
        return 'image/png'
    if raw[:4] == b'RIFF' and raw[8:12] == b'WEBP':
        return 'image/webp'
    if raw[:4] == b'GIF8':
        return 'image/gif'
    return None


class Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, *a):
        pass

    def send(self, code, body, ctype, extra=None):
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def json(self, obj, code=200, extra=None):
        self.send(code, json.dumps(obj, ensure_ascii=False).encode(), 'application/json; charset=utf-8', extra)

    def body(self, limit):
        n = int(self.headers.get('Content-Length') or 0)
        if n > limit:
            raise ValueError('文件太大')
        return self.rfile.read(n) if n else b''

    def authed(self):
        if not PASS:
            return False
        h = self.headers.get('Authorization', '')
        if h.startswith('Bearer ') and hmac.compare_digest(h[7:].strip(), PASS):
            return True
        m = re.search(r'(?:^|;\s*)rk=([^;]+)', self.headers.get('Cookie', ''))
        return bool(m) and hmac.compare_digest(unquote(m.group(1)), PASS)

    def route(self):
        u = urlparse(self.path)
        return unquote(u.path), {k: v[0] for k, v in parse_qs(u.query).items()}

    def static(self, path):
        rel = 'index.html' if path in ('', '/') else path.lstrip('/')
        full = os.path.realpath(os.path.join(STATIC, rel))
        if not full.startswith(os.path.realpath(STATIC) + os.sep) or not os.path.isfile(full):
            full = os.path.join(STATIC, 'index.html')
        with open(full, 'rb') as f:
            self.send(200, f.read(), TYPES.get(os.path.splitext(full)[1], 'application/octet-stream'))

    def guard(self, path):
        if path == '/api/login' or self.authed():
            return True
        self.json({'error': '书库还没设口令（READ_PASSCODE）' if not PASS else 'unauthorized'}, 401)
        return False

    # -- GET --
    def do_GET(self):
        path, q = self.route()
        if not path.startswith('/api/'):
            return self.static(path)
        if not self.guard(path):
            return
        if path == '/api/books':
            return self.json(list_books())
        if path == '/api/settings':
            return self.json(load(os.path.join(DATA, 'settings.json'), {}))
        if path == '/api/pending':
            return self.json(self.pending())
        m = re.match(r'^/api/wall/([a-z-]+)$', path)
        if m and SLOTS.match(m.group(1)):
            p = os.path.join(WALL, m.group(1))
            if not os.path.isfile(p):
                return self.json({'error': 'none'}, 404)
            with open(p, 'rb') as f:
                raw = f.read()
            return self.send(200, raw, img_type(raw) or 'application/octet-stream')
        m = re.match(r'^/api/books/([^/]+)(?:/(\d+))?$', path)
        if m and SLUG.match(m.group(1)):
            bdir = os.path.join(BOOKS, m.group(1))
            meta = load(os.path.join(bdir, 'meta.json'), None)
            if not meta:
                return self.json({'error': 'not found'}, 404)
            if m.group(2) is None:
                meta['slug'] = m.group(1)
                meta['progress'] = load(os.path.join(DATA, 'progress.json'), {}).get(m.group(1))
                return self.json(meta)
            i = int(m.group(2))
            if i >= len(meta['chapters']):
                return self.json({'error': 'not found'}, 404)
            with open(os.path.join(bdir, 'ch', '%03d.txt' % i), encoding='utf-8') as f:
                text = f.read()
            annos = [a for a in load(os.path.join(bdir, 'annos.json'), []) if a.get('ch') == i]
            return self.json({'title': meta['chapters'][i], 'text': text, 'annos': annos})
        m = re.match(r'^/api/annos/([^/]+)$', path)
        if m and SLUG.match(m.group(1)):
            return self.json(load(os.path.join(BOOKS, m.group(1), 'annos.json'), []))
        self.json({'error': 'not found'}, 404)

    def pending(self):
        out = []
        for b in list_books():
            annos = load(os.path.join(BOOKS, b['slug'], 'annos.json'), [])
            answered = {a.get('replyTo') for a in annos if a.get('who') == 'me'}
            for a in annos:
                if a.get('who') == 'her' and a['id'] not in answered:
                    out.append(dict(a, book=b['slug'], bookTitle=b['title']))
        return out

    # -- POST --
    def do_POST(self):
        path, q = self.route()
        if not self.guard(path):
            return
        try:
            return self.post(path)
        except ValueError as e:
            return self.json({'ok': False, 'error': str(e)}, 400)

    def post(self, path):
        if path == '/api/login':
            d = json.loads(self.body(4096) or b'{}')
            if PASS and hmac.compare_digest(str(d.get('pass', '')), PASS):
                ck = 'rk=%s; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax; Secure' % quote(PASS, safe='')
                return self.json({'ok': True}, extra={'Set-Cookie': ck})
            time.sleep(1)
            return self.json({'ok': False, 'error': '口令不对'}, 401)
        if path == '/api/upload':
            raw = self.body(MAX_BOOK)
            if not raw:
                raise ValueError('空文件')
            name = unquote(self.headers.get('X-Filename', 'book.txt'))
            slug, meta = save_book(name, raw)
            return self.json({'ok': True, 'slug': slug, 'title': meta['title'], 'count': len(meta['chapters'])})
        if path == '/api/progress':
            d = json.loads(self.body(4096) or b'{}')
            if not SLUG.match(str(d.get('slug', ''))):
                raise ValueError('slug 不对')
            with LOCK:
                p = os.path.join(DATA, 'progress.json')
                prog = load(p, {})
                prog[d['slug']] = {'ch': int(d.get('ch', 0)), 'pos': float(d.get('pos', 0)), 'ts': int(time.time())}
                save(p, prog)
            return self.json({'ok': True})
        if path == '/api/settings':
            d = json.loads(self.body(16384) or b'{}')
            with LOCK:
                p = os.path.join(DATA, 'settings.json')
                s = load(p, {})
                s.update(d if isinstance(d, dict) else {})
                save(p, s)
            return self.json({'ok': True})
        m = re.match(r'^/api/wall/([a-z-]+)$', path)
        if m and SLOTS.match(m.group(1)):
            raw = self.body(MAX_IMG)
            if not img_type(raw):
                raise ValueError('只认 jpg、png、webp、gif')
            with open(os.path.join(WALL, m.group(1)), 'wb') as f:
                f.write(raw)
            return self.json({'ok': True})
        m = re.match(r'^/api/annos/([^/]+)$', path)
        if m and SLUG.match(m.group(1)) and os.path.isdir(os.path.join(BOOKS, m.group(1))):
            d = json.loads(self.body(65536) or b'{}')
            who = 'me' if d.get('who') == 'me' else 'her'
            a = {'id': uuid.uuid4().hex[:8], 'who': who, 'ch': int(d.get('ch', 0)),
                 'start': int(d.get('start', 0)), 'end': int(d.get('end', 0)),
                 'anchor': str(d.get('anchor', ''))[:500], 'note': str(d.get('note', ''))[:4000],
                 'ts': now()}
            if d.get('replyTo'):
                a['replyTo'] = str(d['replyTo'])[:16]
            if who == 'me':
                a['feel'] = str(d.get('feel', ''))[:12]
                a['why'] = str(d.get('why', ''))[:200]
                a['strength'] = max(1, min(3, int(d.get('strength', 1) or 1)))
            with LOCK:
                p = os.path.join(BOOKS, m.group(1), 'annos.json')
                annos = load(p, [])
                annos.append(a)
                save(p, annos)
            return self.json({'ok': True, 'anno': a})
        self.json({'error': 'not found'}, 404)

    # -- DELETE --
    def do_DELETE(self):
        path, q = self.route()
        if not self.guard(path):
            return
        m = re.match(r'^/api/annos/([^/]+)$', path)
        if m and SLUG.match(m.group(1)):
            with LOCK:
                p = os.path.join(BOOKS, m.group(1), 'annos.json')
                save(p, [a for a in load(p, []) if a.get('id') != q.get('id')])
            return self.json({'ok': True})
        m = re.match(r'^/api/wall/([a-z-]+)$', path)
        if m and SLOTS.match(m.group(1)):
            try:
                os.remove(os.path.join(WALL, m.group(1)))
            except OSError:
                pass
            return self.json({'ok': True})
        m = re.match(r'^/api/books/([^/]+)$', path)
        if m and SLUG.match(m.group(1)):
            shutil.rmtree(os.path.join(BOOKS, m.group(1)), ignore_errors=True)
            return self.json({'ok': True})
        self.json({'error': 'not found'}, 404)


if __name__ == '__main__':
    if not PASS:
        print('注意：READ_PASSCODE 没设，书库会拒绝所有请求')
    print('共读书库 :%d' % PORT)
    ThreadingHTTPServer(('0.0.0.0', PORT), Handler).serve_forever()
