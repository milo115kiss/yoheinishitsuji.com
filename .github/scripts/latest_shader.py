#!/usr/bin/env python3
"""Put one of Yohei's #つぶやきGLSL posts on the site as the "latest" shader.

    python3 latest_shader.py URL SITE_DIR [--dry-run]
    python3 latest_shader.py --self-test SITE_DIR      # every piece in js/shader.js must compile

The post's text is read from X's public embed endpoint (publish.twitter.com/oembed),
the same one any site uses to embed a post; no account or key is needed.

Only posts by @YoheiNishitsuji that carry #つぶやきGLSL are taken. The code has to compile as a twigl
"geekest (300 es)" piece (the same wrapper js/shader.js uses), checked with Mesa,
before anything is written. Keeps the three newest in js/latest.js (newest first), each with
img/still/x<id>.webp; one that drops out loses its files. A post already among them changes nothing.
Needs: moderngl, numpy, pillow, a Mesa GL (run under xvfb-run, glsl_zero_init=true).
"""
import html, json, os, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

ACCOUNT = 'YoheiNishitsuji'
TAG = '#つぶやきGLSL'
MAX_CODE = 1200          # a post is at most 280 characters; this is only a guard
UA = 'site-latest-shader/1.0 (+https://yoheinishitsuji.com)'
DIRECTIVES = {'define', 'undef', 'if', 'ifdef', 'ifndef', 'else', 'elif', 'endif', 'pragma', 'extension', 'line'}
KEEP = 3                 # the newest works shown first in the list; a fourth pushes out the one added first
LATEST_HEAD = '/* Written by .github/workflows/latest-shader.yml from posts on X, in the order they were sent (last sent first; the site shows them newest post first). Not edited by hand. */\n'


def key_of(entry):
    return 'x' + entry['id']


def read_latest(site):
    """The works in js/latest.js, newest first (an older single entry reads as a list of one)."""
    f = site / 'js/latest.js'
    m = re.search(r'window\.SHADER_LATEST = (.*);\s*$', f.read_text(), re.S) if f.exists() else None
    v = json.loads(m.group(1)) if m else None
    v = [v] if isinstance(v, dict) else (v or [])
    return [e for e in v if isinstance(e, dict) and re.fullmatch(r'\d{5,25}', str(e.get('id', '')))]


def write_latest(site, entries):
    (site / 'js/latest.js').write_text(LATEST_HEAD + 'window.SHADER_LATEST = '
                                       + json.dumps(entries, ensure_ascii=True, indent=0).replace('</', '<\\/') + ';\n')


def output(name, value):
    gh = os.environ.get('GITHUB_OUTPUT')
    if gh:
        with open(gh, 'a') as f:
            f.write(f'{name}={value}\n')


def fail(msg):
    print('::error::' + msg)
    sys.exit(1)


def status_id(url):
    u = urllib.parse.urlsplit(url.strip())
    if u.scheme not in ('http', 'https'):
        fail('Not a link to a post: ' + url)
    host = (u.hostname or '').lower()
    if host not in ('x.com', 'www.x.com', 'mobile.x.com', 'twitter.com', 'www.twitter.com', 'mobile.twitter.com'):
        fail('Not a link to a post on X: ' + url)
    m = re.match(r'^/([A-Za-z0-9_]{1,15})/status(?:es)?/(\d{5,25})(?:/|$)', u.path)
    if not m:
        fail('Not a link to a post: ' + url)
    if m.group(1).lower() not in (ACCOUNT.lower(), 'i'):
        fail(f'Only posts by @{ACCOUNT} are taken (this link names @{m.group(1)}).')
    return m.group(2)


def oembed(sid):
    q = urllib.parse.urlencode({'url': f'https://twitter.com/{ACCOUNT}/status/{sid}', 'omit_script': '1',
                                'dnt': 'true', 'lang': 'en', 'hide_thread': 'true'})
    req = urllib.request.Request('https://publish.twitter.com/oembed?' + q, headers={'User-Agent': UA})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (403, 404):
                fail(f'X did not give the post (HTTP {e.code}). Is it public, and not deleted?')
            err = e
        except Exception as e:  # network
            err = e
        time.sleep(3 * (attempt + 1))
    fail(f'Could not reach X: {err}')


def text_of(blockquote):
    """The post's text from the embed HTML: links become their text, <br> a new line,
    hashtags and the picture/video link go (a hashtag that is a GLSL directive stays)."""
    m = re.search(r'<p\b[^>]*>(.*?)</p>', blockquote, re.S)
    if not m:
        fail('The embed had no text.')
    p = m.group(1)
    p = re.sub(r'<br\s*/?>', '\n', p, flags=re.I)

    def anchor(a):
        href, inner = a.group(1), html.unescape(re.sub(r'<[^>]+>', '', a.group(2)))
        if '/hashtag/' in href:
            return inner if inner[1:].lower() in DIRECTIVES else ' '
        if re.match(r'^(pic\.(twitter|x)\.com/|https?://t\.co/)', inner):
            return ' '
        return inner
    p = re.sub(r'<a\b[^>]*href="([^"]*)"[^>]*>(.*?)</a>', anchor, p, flags=re.S)
    p = html.unescape(re.sub(r'<[^>]+>', '', p))
    p = p.replace('\u00a0', ' ').replace('\u200b', '')
    return '\n'.join(l.strip() for l in p.split('\n'))


def date_of(blockquote):
    links = re.findall(r'<a\b[^>]*>([^<]*)</a>\s*</blockquote>', blockquote)
    if links:
        try:
            return time.strftime('%Y-%m-%d', time.strptime(links[-1].strip(), '%B %d, %Y'))
        except ValueError:
            pass
    return time.strftime('%Y-%m-%d', time.gmtime())


def wrapper(site):
    """The same wrapper js/shader.js compiles every piece in (twigl geekest 300 es)."""
    js = (site / 'js/shader.js').read_text()
    env = re.search(r'const ENV = `(.*?)`;', js, re.S)
    wrap = re.search(r'const wrap = code => `(.*?)`;', js, re.S)
    if not env or not wrap:
        fail('js/shader.js no longer has ENV / wrap where this script expects them.')
    tpl = wrap.group(1).replace('${ENV}', env.group(1))
    return lambda code: tpl.replace('${code}', code)


class GL:
    VERT = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}'

    def __init__(self):
        import moderngl, numpy as np
        self.np, self.ctx = np, moderngl.create_standalone_context(require=330)
        print('GL:', self.ctx.info['GL_RENDERER'], flush=True)
        self.vbo = self.ctx.buffer(np.array([-1, -1, 3, -1, -1, 3], dtype='f4').tobytes())

    def compile(self, frag):
        try:
            return self.ctx.program(vertex_shader=self.VERT, fragment_shader=frag), None
        except Exception as e:
            return None, str(e)

    def render(self, prog, w, h, t, out):
        from PIL import Image
        fbo = self.ctx.simple_framebuffer((w, h)); fbo.use()
        for name, val in (('r', (w, h)), ('m', (0.0, 0.0)), ('t', t), ('f', 0.0), ('s', 0.0)):
            if name in prog:
                prog[name].value = val
        vao = self.ctx.vertex_array(prog, [(self.vbo, '2f', 'a')])
        fbo.clear(0, 0, 0, 1); vao.render(); self.ctx.finish()
        img = Image.frombytes('RGBA', (w, h), fbo.read(components=4)).transpose(Image.FLIP_TOP_BOTTOM).convert('RGB')
        img.save(out, quality=78, method=6)
        return float(self.np.asarray(img).mean())


def trims(code):
    """The code, then the same text with what can't be GLSL taken off: emoji and other
    non-ASCII characters (GLSL is ASCII only, so a 🎄 before the code went in with it),
    then up to four words of a title or caption on the same line as the code."""
    yield code
    plain = re.sub(r'[^\x00-\x7f]+', ' ', code).strip()
    if plain and plain != code:
        yield plain
    words = plain.split(' ')
    for k in range(1, min(5, len(words))):
        yield ' '.join(words[k:]).strip()
        yield ' '.join(words[:-k]).strip()


def candidates(text):
    """Code, title pairs: the whole text first, then with lines dropped from the start
    (a title) and the end (a caption), each also with stray characters and words trimmed
    off; longest code first, so the most of the post that compiles is what is shown."""
    lines = [l for l in text.split('\n')]
    out, seen = [], set()
    n = len(lines)
    for a in range(n):
        for b in range(n, a, -1):
            title = next((l for l in lines[:a] if l.strip()), '').strip()
            for code in trims('\n'.join(lines[a:b]).strip()):
                if len(code) < 20 or (';' not in code) or code in seen:
                    continue
                seen.add(code); out.append((code, title))
    out.sort(key=lambda c: -len(c[0]))
    return out


def self_test(site):
    js = (site / 'js/shader.js').read_text()
    wrap, gl, bad = wrapper(site), GL(), 0
    works = [(k, c.replace("\\'", "'")) for k, c in re.findall(r"\n    (\w+): \{\n      post: '[^']*',\n      code: '([^']*)'", js)]
    works += [(key_of(e), e['code']) for e in read_latest(site)]   # and the newest works from X
    for k, code in works:
        _, err = gl.compile(wrap(code))
        print(k, 'ok' if not err else 'FAIL ' + err[:200]); bad += bool(err)
    sys.exit(1 if bad else 0)


def main(argv):
    if argv[:1] == ['--self-test']:
        return self_test(Path(argv[1]))
    dry = '--dry-run' in argv
    url, site = [a for a in argv if a != '--dry-run'][:2]
    site = Path(site)
    sid = status_id(url)
    have = read_latest(site)
    if any(e['id'] == sid for e in have):
        print(f'This post is already one of the {len(have)} newest works on the site; nothing changes.')
        output('added', '0'); return
    data = oembed(sid)
    author = (data.get('author_url') or '').rstrip('/').rsplit('/', 1)[-1]
    if author.lower() != ACCOUNT.lower():
        fail(f'Only posts by @{ACCOUNT} are taken (this post is by @{author or "?"}).')
    bq = data.get('html') or ''
    if dry:
        print('--- embed html ---\n' + bq + '\n------------------')
    # only works: the post itself has to carry the #つぶやきGLSL tag (replies and other posts are left alone)
    tags = [html.unescape(re.sub(r'<[^>]+>', '', t)).strip() for t in
            re.findall(r'<a\b[^>]*href="[^"]*/hashtag/[^"]*"[^>]*>(.*?)</a>', bq, re.S)]
    if not any(t.lower() == TAG.lower() for t in tags):
        fail(f'This post has no {TAG} tag, so it was not put on the site.')
    text = text_of(bq)
    print('--- post text ---\n' + text + '\n-----------------')
    wrap, gl = wrapper(site), GL()
    chosen, first_err = None, None
    for code, title in candidates(text):
        if len(code) > MAX_CODE:
            continue
        prog, err = gl.compile(wrap(code))
        if prog:
            chosen = (code, title, prog); break
        first_err = first_err or err
    if not chosen:
        fail('No twigl (geekest 300 es) code that compiles was found in the post.'
             + (' First error: ' + first_err.strip().splitlines()[0][:300] if first_err else ''))
    code, title, prog = chosen
    title = title[:80] or 'untitled'
    entry = {'id': sid, 'post': f'https://x.com/{ACCOUNT}/status/{sid}', 'title': title,
             'date': date_of(bq), 'code': code}
    print('--- chosen ---'); print(json.dumps(entry, ensure_ascii=False, indent=1))
    print(f'{len(code)} characters')
    key = key_of(entry)
    keep = [entry] + have[:KEEP - 1]
    drop = have[KEEP - 1:]
    print('--- newest works after this ---')
    for e in keep:
        print(' ', key_of(e), e.get('date'), e.get('post'))
    for e in drop:
        print('  drops out:', key_of(e), e.get('date'), e.get('post'))
    out = Path('/tmp') / (key + '.webp') if dry else site / 'img/still' / (key + '.webp')
    t0 = time.time()
    mean = gl.render(prog, 1280, 720, 3.0, out)
    print(f'still: {out} mean={mean:.1f} ({time.time() - t0:.1f}s)')
    if mean < 1:
        print('::warning::The still came out black in Mesa; it may still run in browsers.')
    if dry:
        return
    write_latest(site, keep)
    for e in drop:   # a work that drops out takes its picture and recording with it
        for f in (site / 'img/still' / (key_of(e) + '.webp'), site / 'img/loop' / (key_of(e) + '.mp4')):
            if f.exists():
                f.unlink(); print('removed', f.relative_to(site))
    for f in (site / 'img/still/latest.webp', site / 'img/loop/latest.mp4'):   # files of the single-latest version
        if f.exists():
            f.unlink(); print('removed', f.relative_to(site))
    output('added', '1'); output('key', key)
    print(f'wrote js/latest.js ({len(keep)} works) and img/still/{key}.webp')

if __name__ == '__main__':
    main(sys.argv[1:])
