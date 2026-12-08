"""Shared paths and helpers for the studio tools. Every tool serves the studio ROOT (so episodes share studio/, cast/
and sets/) and opens the episode's page under it."""
import json, os, subprocess, sys, threading, functools, http.server

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKILL = os.path.join(ROOT, '.claude', 'skills', 'papercraft', 'scripts')
CAPTURE = os.path.join(SKILL, 'capture.py')
MEASURE = os.path.join(SKILL, 'measure.py')
PY = os.path.join(ROOT, '.venv', 'bin', 'python') if os.path.exists(os.path.join(ROOT, '.venv', 'bin', 'python')) else sys.executable


def episode(arg):
    """'shorts/001-x', '001' or an absolute path -> (abs dir, page path relative to ROOT, slug)."""
    d = arg if os.path.isabs(arg) else os.path.join(ROOT, arg)
    if not os.path.isdir(d):
        key = os.path.basename(arg.rstrip('/'))
        hits = [p for p in sorted(os.listdir(os.path.join(ROOT, 'shorts'))) if p.startswith(key) and p != '_template']
        if len(hits) != 1:
            raise SystemExit(f'no single episode matches {arg!r} (found {hits})')
        d = os.path.join(ROOT, 'shorts', hits[0])
    d = os.path.abspath(d)
    if not os.path.exists(os.path.join(d, 'episode.js')):
        raise SystemExit(f'{d} has no episode.js')
    return d, os.path.relpath(os.path.join(d, 'index.html'), ROOT), os.path.basename(d)


def capture(ep_dir, page, shots, size='reel', extra=(), out='frames'):
    cmd = [PY, CAPTURE, ROOT, *shots, '--page', page, '--out', os.path.join(ep_dir, out), '--size', size, *extra]
    print('$', ' '.join(os.path.relpath(c, ROOT) if c.startswith(ROOT) else c for c in cmd), flush=True)
    r = subprocess.run(cmd, cwd=ROOT, text=True, capture_output=True)
    keep = [l for l in (r.stdout + r.stderr).splitlines() if 'willReadFrequently' not in l and 'fromDrawing' not in l]
    print('\n'.join(keep))
    if r.returncode:
        raise SystemExit(f'capture failed (exit {r.returncode})')
    return keep


def probe(page, size='1080x1920'):
    """Load the page headless and return window.__film (shot list, continuity, clips()) and any page errors."""
    from playwright.sync_api import sync_playwright
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    W, H = (int(v) for v in size.split('x'))
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'])
        pg = b.new_page(viewport={'width': min(W, 1200), 'height': min(H, 1200)})
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: errors.append('console: ' + m.text) if m.type in ('error', 'warning') and 'willReadFrequently' not in m.text and 'fromDrawing' not in m.text else None)
        pg.goto(f'http://127.0.0.1:{srv.server_port}/{page}?capture&size={size}')
        pg.wait_for_function('window.__papercraft && window.__papercraft.ready || window.__papercraftError', timeout=240000)
        film = pg.evaluate('(() => { const f = window.__film; if (!f) return null; return { ...f, clips: f.clips() }; })()')
        b.close()
    srv.shutdown()
    return film, errors


def load_json(path, default=None):
    return json.load(open(path)) if os.path.exists(path) else default
