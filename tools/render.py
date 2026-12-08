#!/usr/bin/env python3
"""Render an episode's master: the whole film on the fixed clock, with the paper sounds and the score mixed (music
leads), checked frame by frame; then the finish (title cards) if the episode has titles.json.

    python3 tools/render.py shorts/001-my-short [--size reel|1080p|square|feed] [--fps 30] [--no-finish]

Writes <episode>/out/<slug>-<size>-master.mp4 (no text) and, after the finish, <slug>-<size>-<lang>.mp4."""
import argparse, os, shutil, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import ROOT, PY, episode, capture, probe

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('episode'); ap.add_argument('--size', default='reel'); ap.add_argument('--fps', default='30')
    ap.add_argument('--no-finish', action='store_true'); ap.add_argument('--lang', default='all')
    a = ap.parse_args()
    ep, page, slug = episode(a.episode)
    size_px = {'reel': '1080x1920', '1080p': '1920x1080', 'square': '1080x1080', 'feed': '1080x1350'}.get(a.size, a.size)
    film, errors = probe(page, size_px)
    if not film: raise SystemExit('no window.__film')
    if not film['continuity']['ok']: print('WARNING: camera continuity issues', film['continuity']['issues'])
    if film.get('clips'): print(f"WARNING: {len(film['clips'])} actor poses cut through other cards (tools/review.py lists them)")
    dur = film['duration']
    capture(ep, page, [f'{slug}-{a.size}:timeline={dur:.3f},{a.fps}'], size=a.size, extra=['--audio', '--verify-frames', '4'])
    os.makedirs(os.path.join(ep, 'out'), exist_ok=True)
    src = os.path.join(ep, 'frames', f'{slug}-{a.size}.mp4'); master = os.path.join(ep, 'out', f'{slug}-{a.size}-master.mp4')
    shutil.copyfile(src, master); print('master ->', os.path.relpath(master, ROOT))
    if not a.no_finish and os.path.exists(os.path.join(ep, 'titles.json')):
        subprocess.run([PY, os.path.join(ROOT, 'tools', 'finish.py'), ep, '--master', master, '--lang', a.lang], check=True, cwd=ROOT)

if __name__ == '__main__':
    main()
