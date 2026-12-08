#!/usr/bin/env python3
"""Review an episode: checks, a still at two moments of every shot, a contact sheet with the Reel safe box, and the
style gates. Run it after every change to the shooting script; look at the sheet before anything else.

    python3 tools/review.py shorts/001-my-short [--size reel|1080p] [--only SHOT,SHOT]

Prints: page errors, the shot list, camera continuity, card clipping of every actor through its performance.
Writes: <episode>/frames/review/*.png, <episode>/frames/review-sheet.png. Exit 1 on an error or a failed check."""
import argparse, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import ROOT, PY, MEASURE, episode, capture, probe
from PIL import Image, ImageDraw, ImageFont

SIZES = {'reel': '1080x1920', '1080p': '1920x1080', 'square': '1080x1080', 'feed': '1080x1350'}

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('episode'); ap.add_argument('--size', default='reel'); ap.add_argument('--only', default='')
    ap.add_argument('--at', default='0.3,0.85', help='moments within each shot, as fractions of it')
    a = ap.parse_args()
    ep, page, slug = episode(a.episode); size = SIZES.get(a.size, a.size); W, H = (int(v) for v in size.split('x'))
    film, errors = probe(page, size)
    bad = False
    if errors: print('PAGE ERRORS / WARNINGS:'); [print('  ', e) for e in errors[:20]]; bad = bad or any(not e.startswith('console: ') for e in errors)
    if not film: raise SystemExit('the page published no window.__film: does episode.js call directFilm()?')
    print(f"\n{slug}: {film['duration']:.2f} s, {len(film['shots'])} shots, cuts at {', '.join(f'{c:.2f}' for c in film['cuts']) or 'none'}")
    for s in film['shots']: print(f"  {s['name']:<14} {s['t0']:6.2f} - {s['t1']:6.2f}  ({s['t1'] - s['t0']:.2f} s)  {s['note']}")
    print('camera continuity:', 'OK' if film['continuity']['ok'] else f"JUMPS {film['continuity']['issues']}")
    clips = film.get('clips') or []
    print('actor card clipping:', 'none' if not clips else f'{len(clips)} poses cut through:')
    for c in clips[:12]: print('  ', c)
    bad = bad or not film['continuity']['ok'] or bool(clips)
    only = set(filter(None, a.only.split(',')))
    fr = [float(x) for x in a.at.split(',')]
    shots, labels = [], []
    for i, s in enumerate(film['shots']):
        if only and s['name'] not in only: continue
        for k, f in enumerate(fr):
            t = s['t0'] + f * (s['t1'] - s['t0']); name = f"{i + 1:02d}-{s['name']}-{'abcdef'[k]}"
            shots.append(f'{name}:time={t:.3f}'); labels.append((name, s['name'], t))
    capture(ep, page, shots, size=size, out=os.path.join('frames', 'review'))
    # the contact sheet: shots in rows, the platform-safe box drawn on tall frames
    cols = len(fr); tw = 360 if H > W else 480; th = round(tw * H / W)
    sheet = Image.new('RGB', (cols * tw, (len(labels) // cols) * (th + 28)), '#f4efe2'); d = ImageDraw.Draw(sheet)
    try: font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Georgia.ttf', 17)
    except OSError: font = ImageFont.load_default()
    for j, (name, shot, t) in enumerate(labels):
        im = Image.open(os.path.join(ep, 'frames', 'review', name + '.png')).convert('RGB').resize((tw, th))
        x, y = (j % cols) * tw, (j // cols) * (th + 28)
        sheet.paste(im, (x, y + 28)); d.text((x + 8, y + 5), f'{shot}  {t:.2f}s', fill='#2b2420', font=font)
        if H > W:   # every platform's clear box on a 1080x1920 frame: x 120-888, y 288-1248 (formats.md section 5)
            sx, sy = tw / W, th / H
            d.rectangle([x + 120 * sx, y + 28 + 288 * sy, x + 888 * sx, y + 28 + 1248 * sy], outline='#e04a3a', width=1)
    out = os.path.join(ep, 'frames', 'review-sheet.png'); sheet.save(out); print('contact sheet ->', os.path.relpath(out, ROOT))
    stills = [os.path.join(ep, 'frames', 'review', n + '.png') for n, _, _ in labels]
    print('\nstyle gates (starting points, not proof: look at the sheet):')
    subprocess.run([PY, MEASURE, *stills, '--compact'], cwd=ROOT)
    sys.exit(1 if bad else 0)

if __name__ == '__main__':
    main()
