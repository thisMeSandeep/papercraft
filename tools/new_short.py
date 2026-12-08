#!/usr/bin/env python3
"""Start a new short: numbers it, copies shorts/_template (brief, story, shot list, titles, page, shooting script).

    python3 tools/new_short.py "The Folded One"        -> shorts/002-the-folded-one/
Then: fill brief.md -> story.md -> shots.md, write episode.js, and run tools/review.py on it."""
import os, re, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import ROOT

def main():
    if len(sys.argv) < 2: raise SystemExit(__doc__)
    title = ' '.join(sys.argv[1:]).strip()
    shorts = os.path.join(ROOT, 'shorts')
    nums = [int(m.group(1)) for d in os.listdir(shorts) if (m := re.match(r'(\d{3})-', d))]
    num = f'{(max(nums) + 1) if nums else 1:03d}'
    slug = f"{num}-{re.sub(r'[^a-z0-9]+', '-', title.lower()).strip('-')}"
    dst = os.path.join(shorts, slug)
    if os.path.exists(dst): raise SystemExit(f'{dst} exists')
    shutil.copytree(os.path.join(shorts, '_template'), dst)
    for f in os.listdir(dst):
        p = os.path.join(dst, f)
        if os.path.isfile(p):
            s = open(p).read().replace('{{NUM}}', num).replace('{{TITLE}}', title).replace('{{SLUG}}', slug); open(p, 'w').write(s)
    print(f'new short -> shorts/{slug}/  (brief.md, story.md, shots.md, episode.js, titles.json)')

if __name__ == '__main__':
    main()
