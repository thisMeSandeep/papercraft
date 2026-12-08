#!/usr/bin/env python3
"""The finish: burn the episode's title cards into its master, once per language. Text stays OUT of the 3D render,
so a line can be rewritten or translated without rendering the film again (wordless films travel; only the cards
change per language).

    python3 tools/finish.py shorts/001-my-short [--master PATH] [--lang all|en|es]

titles.json:
  { "font": "studio/fonts/YourFont.ttf",        (optional; an OFL / licensed font for anything you publish)
    "languages": ["en", "es"],
    "cards": [ { "t0": 9.4, "t1": 12.0, "text": { "en": "Say hello.", "es": "Saluda." }, "y": 0.36, "size": 76 } ] }
A card is printed paper: cream stock, ink lettering, a thin dark cut edge, a soft shadow. It folds UP from the page
on a hinge at its base (fast, a small overshoot, settles) and folds back down at the end: paper motion, never a fade.
y is the card's centre as a fraction of the frame height; on a 9:16 frame keep it inside the clear box (0.15-0.65)."""
import argparse, json, os, random, subprocess, sys, textwrap
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _common import ROOT, episode, load_json
from PIL import Image, ImageDraw, ImageFilter, ImageFont

STOCK, INK, EDGE, LIP, SHADOW = (244, 234, 212), (43, 36, 32), (90, 70, 54), (255, 250, 236), (58, 40, 26)
FALLBACK_FONT = '/System/Library/Fonts/Supplemental/Georgia.ttf'

def probe_video(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', path], capture_output=True, text=True, check=True)
    j = json.loads(r.stdout); s = j['streams'][0]; return s['width'], s['height'], float(j['format']['duration'])

def card_png(text, font_path, size, max_w, out, seed=1):
    font = ImageFont.truetype(font_path, size)
    avg = font.getlength('abcdefghijklmnopqrstuvwxyz') / 26
    lines = []
    for para in text.split('\n'): lines += textwrap.wrap(para, max(8, int(max_w / avg))) or ['']
    lh = int(size * 1.22); tw = max(int(font.getlength(l)) for l in lines); th = lh * len(lines)
    padx, pady, sh = int(size * 0.7), int(size * 0.5), int(size * 0.35)
    cw, ch = tw + 2 * padx, th + 2 * pady
    W, H = cw + 3 * sh, ch + 3 * sh
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    # the shadow it drops on the frame: soft, warm, offset down-right (the key light comes from up-left)
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(shadow).rounded_rectangle([sh + sh // 2, sh + sh, sh + cw + sh // 2, sh + ch + sh], radius=6, fill=SHADOW + (110,))
    img = Image.alpha_composite(img, shadow.filter(ImageFilter.GaussianBlur(sh * 0.55)))
    # the card: stock with a quiet fibre, a thin dark cut edge, a pale lip on the lit (top, left) edges
    rnd = random.Random(seed); stock = Image.new('RGBA', (cw, ch), STOCK + (255,)); px = stock.load()
    for _ in range(cw * ch // 9):
        x, y = rnd.randrange(cw), rnd.randrange(ch); d = rnd.choice((-9, -6, 5, 7)); r, g, b, a = px[x, y]; px[x, y] = (r + d, g + d, b + d, 255)
    stock = stock.filter(ImageFilter.GaussianBlur(0.6))
    mask = Image.new('L', (cw, ch), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, cw - 1, ch - 1], radius=6, fill=255)
    img.paste(stock, (sh, sh), mask)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([sh, sh, sh + cw - 1, sh + ch - 1], radius=6, outline=EDGE + (255,), width=2)
    d.line([(sh + 6, sh + 3), (sh + cw - 8, sh + 3)], fill=LIP + (200,), width=2); d.line([(sh + 3, sh + 6), (sh + 3, sh + ch - 8)], fill=LIP + (200,), width=2)
    for i, l in enumerate(lines):
        lw = font.getlength(l); d.text((sh + (cw - lw) / 2, sh + pady + i * lh), l, font=font, fill=INK + (255,))
    img = img.rotate(rnd.uniform(-1.4, 1.4), resample=Image.BICUBIC, expand=False)
    img.save(out); return img.size

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('episode'); ap.add_argument('--master'); ap.add_argument('--lang', default='all')
    a = ap.parse_args()
    ep, page, slug = episode(a.episode)
    T = load_json(os.path.join(ep, 'titles.json'))
    if not T or not T.get('cards'): raise SystemExit('no titles.json cards: nothing to finish')
    master = a.master or max((os.path.join(ep, 'out', f) for f in os.listdir(os.path.join(ep, 'out')) if f.endswith('-master.mp4')), key=os.path.getmtime)
    W, H, dur = probe_video(master)
    font = T.get('font'); font = os.path.join(ROOT, font) if font and not os.path.isabs(font) else font
    if not font or not os.path.exists(font):
        print(f'note: no font in titles.json (or missing): drafting with Georgia. Put a licensed / OFL font in studio/fonts before publishing.'); font = FALLBACK_FONT
    langs = T.get('languages') or ['en']
    if a.lang != 'all': langs = [a.lang]
    tag = os.path.basename(master).replace('-master.mp4', '')
    os.makedirs(os.path.join(ep, 'out', 'cards'), exist_ok=True)
    for lang in langs:
        inputs, chains, last = ['-i', master], [], '0:v'
        for i, c in enumerate(T['cards']):
            text = c['text'][lang] if isinstance(c['text'], dict) else c['text']
            png = os.path.join(ep, 'out', 'cards', f'{tag}-{lang}-{i}.png')
            cw, chh = card_png(text, font, int(c.get('size', 72) * W / 1080), min(W * 0.66, 700 * W / 1080), png, seed=i + 1)
            yc = c.get('y', 0.36) * H
            if H > W and not (288 <= yc - chh / 2 and yc + chh / 2 <= 1248 * H / 1920):
                print(f'WARNING: card {i} ("{text[:24]}") leaves the 9:16 clear box (y 288-1248 px): platform captions may cover it')
            t0, t1 = float(c['t0']), min(float(c['t1']), dur)
            fin, fout = c.get('in', 0.45), c.get('out', 0.35)
            # the hinge: the card's on-screen height is |cos| of its angle from upright; it rises with a ~10 % overshoot
            u = f'clip((t-{t0})/{fin},0,1)'; pop = f'(1+2.9*pow({u}-1,3)+1.9*pow({u}-1,2))'
            v = f'clip((t-({t1}-{fout}))/{fout},0,1)'
            k = f'abs(cos(PI/2*(1-{pop})))*cos(PI/2*{v}*{v})'
            inputs += ['-loop', '1', '-t', f'{dur:.3f}', '-i', png]
            chains.append(f"[{i + 1}:v]format=rgba,scale=w=iw:h='max(2,ih*{k})':eval=frame[c{i}]")
            chains.append(f"[{last}][c{i}]overlay=x=(W-w)/2:y={yc + chh / 2:.1f}-h:eval=frame:enable='between(t,{t0},{t1})'[v{i}]")
            last = f'v{i}'
        out = os.path.join(ep, 'out', f'{tag}-{lang}.mp4')
        cmd = ['ffmpeg', '-y', '-loglevel', 'error', *inputs, '-filter_complex', ';'.join(chains), '-map', f'[{last}]', '-map', '0:a?',
               '-c:v', 'libx264', '-profile:v', 'high', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p',
               '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'copy', '-movflags', '+faststart', '-t', f'{dur:.3f}', out]
        subprocess.run(cmd, check=True)
        print(f'finish [{lang}] ->', os.path.relpath(out, ROOT))

if __name__ == '__main__':
    main()
