#!/usr/bin/env python3
"""Stills of any page at several times, in one browser load per time (capture.py names one file per spec).
  .venv/bin/python tools/stills.py "cast/_sheet/index.html?view=faces&who=young-man" 900x900 faces 0.5,1.5,2.5
  -> cast/_sheet/frames/faces-0.5.png ... (the out folder: --out, default the page's frames/)"""
import argparse, subprocess, sys
from pathlib import Path
from _common import ROOT, CAPTURE, PY

a = argparse.ArgumentParser()
a.add_argument('page'); a.add_argument('size'); a.add_argument('name'); a.add_argument('times')
a.add_argument('--out', default=None)
o = a.parse_args()
out = o.out or str(Path(o.page.split('?')[0]).parent / 'frames')
specs = [f'{o.name}-{t}:time={t}' for t in o.times.split(',')]
r = subprocess.run([PY, CAPTURE, str(ROOT), *specs, '--page', o.page, '--out', out, '--size', o.size], capture_output=True, text=True)
for line in (r.stdout + r.stderr).splitlines():
    if 'error' in line.lower() or 'warning' in line.lower() or '->' in line: print(line)
sys.exit(r.returncode)
