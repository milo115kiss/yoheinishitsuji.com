"""Render each work as a short seamless video loop, for phones too weak to run the shaders live.

    xvfb-run -a python3 .github/scripts/make_loops.py SITE [KEY ...]

With no keys, every piece in js/shader.js and the newest ones in js/latest.js are rendered
(KEY 'latest' means the newest post).
Each loop is 6 s at 24 fps: 7 s are rendered and the last second is cross-faded into the
first, so the clip runs on without a seam. Software GL (Mesa) renders it, with
glsl_zero_init=true so the pieces see zeroed variables as in WebGL. Output: img/loop/KEY.mp4
(H.264, no sound, 480 px on the long side). The latest-shader workflow runs this
for the newest post, so a new work gets its loop when it is published.
"""
import json, os, re, subprocess, sys, tempfile, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
os.environ.setdefault('glsl_zero_init', 'true')
from latest_shader import GL, wrapper, read_latest, key_of
from glsl_init import fix as zero_init   # Mesa's glsl_zero_init misses variables declared in a for(...) header

FPS, LOOP, FADE, LONG = 24, 6.0, 1.0, 480


def pieces(site):
    js = (site / 'js/shader.js').read_text()
    out = {k: c.replace("\\'", "'") for k, c in re.findall(r"\n    (\w+): \{\n      post: '[^']*',\n      code: '([^']*)'", js)}
    for e in read_latest(site):          # the newest works from X, keyed x<post id>
        out[key_of(e)] = e['code']
    ar = {}
    m = re.search(r'SHADER_AR\s*=\s*(\{[^}]*\})', js)
    if m:
        for k, v in re.findall(r'(\w+)\s*:\s*([0-9.]+(?:\s*/\s*[0-9.]+)?)', m.group(1)):
            a, _, b = v.partition('/'); ar[k] = float(a) / float(b) if b else float(a)
    return out, ar


def render(gl, frag, w, h, frames_dir):
    import numpy as np
    from PIL import Image
    prog, err = gl.compile(frag)
    if not prog: raise RuntimeError(err)
    fbo = gl.ctx.simple_framebuffer((w, h)); fbo.use()
    vao = gl.ctx.vertex_array(prog, [(gl.vbo, '2f', 'a')])
    n, nf = int(LOOP * FPS), int(FADE * FPS)
    def frame(i):
        for name, val in (('r', (w, h)), ('m', (0.0, 0.0)), ('t', i / FPS), ('f', float(i)), ('s', 0.0)):
            if name in prog: prog[name].value = val
        fbo.clear(0, 0, 0, 1); vao.render(); gl.ctx.finish()
        return np.frombuffer(fbo.read(components=3), np.uint8).reshape(h, w, 3)[::-1].astype(np.float32)
    tail = [frame(n + i) for i in range(nf)]   # the second after the loop, to fade into its start
    for i in range(n):
        f = frame(i)
        if i < nf:
            a = (i + 0.5) / nf; f = f * a + tail[i] * (1 - a)
        Image.fromarray(np.clip(f, 0, 255).astype(np.uint8)).save(f'{frames_dir}/{i:04d}.png')


def main(argv):
    site = Path(argv[0]); want = argv[1:]
    src, ar = pieces(site)
    wrap, gl = wrapper(site), GL()
    out = site / 'img/loop'; out.mkdir(parents=True, exist_ok=True)
    newest = [key_of(e) for e in read_latest(site)]
    want = [(newest[0] if newest else k) if k == 'latest' else k for k in want]   # 'latest': the newest post
    for k in want or list(src):
        if k not in src: print(k, 'not found'); continue
        a = ar.get(k, 16 / 9)
        w, h = (LONG, LONG / a) if a >= 1 else (LONG * a, LONG)
        w, h = int(round(w / 2)) * 2, int(round(h / 2)) * 2
        t0 = time.time()
        with tempfile.TemporaryDirectory() as d:
            render(gl, zero_init(wrap(src[k])), w, h, d)
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', f'{d}/%04d.png', '-c:v', 'libx264', '-preset', 'slow',
                            '-crf', '32', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', str(out / f'{k}.mp4')], check=True)
        print(f'{k}: {w}x{h} {(out / (k + ".mp4")).stat().st_size // 1024} KB in {time.time() - t0:.0f}s', flush=True)


if __name__ == '__main__':
    main(sys.argv[1:])
