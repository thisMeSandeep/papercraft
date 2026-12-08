// HUMAN CUT-OUTS: realistic young adults as flat paper puppets (the cut-out lineage: Lotte Reiniger, paper theatre),
// drawn in three-quarter view facing screen-right, ~7 heads tall, with elbows and knees, a 3/4 face (eye whites and
// irises, brows, a nose on the profile, lips), replacement faces for expressions, clothes and hair as their own cut
// layers. cast/<name>/character.js gives a spec (skin, hair, outfit, build) and gets back a rig for perform().
//
// Joints (all in the picture plane; + turns toward the way the puppet faces): hips (raised by bodyY and the walk's
// bob), body (pivot at the hip joint: - leans forward), head (neck), armF/armB (shoulders) with foreF/foreB (elbows),
// legF/legB (hips) with shinF/shinB (knees), skirt (waist, if any). F = the near limb, B = the far one (a step darker).
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';

const D = P2.draw2;
export const FACES = ['neutral', 'smile', 'laugh', 'sad', 'surprised', 'worried', 'annoyed', 'blink'];

// ---- poses (degrees in the picture plane). Raised front arms stay ahead of the face (never across it). ----------------
const REST = { armF: { z: 4 }, foreF: { z: 12 }, armB: { z: -4 }, foreB: { z: 10 } };
export const HUMAN_POSES = {
  rest: REST,
  wave: { armF: { z: 100 }, foreF: { z: 62 }, head: { z: 5 }, body: { z: 2 }, armB: { z: -4 }, foreB: { z: 10 } },
  waveB: { armF: { z: 100 }, foreF: { z: 30 }, head: { z: 5 }, body: { z: 2 }, armB: { z: -4 }, foreB: { z: 10 } },
  waveL: { armB: { z: 160 }, foreB: { z: 20 }, head: { z: 5 }, armF: { z: 4 }, foreF: { z: 12 } },
  waveLB: { armB: { z: 150 }, foreB: { z: 45 }, head: { z: 5 }, armF: { z: 4 }, foreF: { z: 12 } },
  cheer: { armF: { z: 118 }, foreF: { z: 50 }, armB: { z: 165 }, foreB: { z: 10 }, head: { z: 10 }, bodyY: 0.08 },
  jump: { armF: { z: 110 }, foreF: { z: 30 }, armB: { z: 150 }, foreB: { z: 15 }, legF: { z: 40 }, shinF: { z: -70 }, legB: { z: -10 }, shinB: { z: -40 }, bodyY: 0.7 },
  crouch: { body: { z: -22 }, head: { z: 14 }, legF: { z: 70 }, shinF: { z: -110 }, legB: { z: 50 }, shinB: { z: -100 }, armF: { z: 40 }, foreF: { z: 50 }, armB: { z: 30 }, foreB: { z: 40 }, bodyY: -0.55 },
  sit: { legF: { z: 88 }, shinF: { z: -88 }, legB: { z: 84 }, shinB: { z: -84 }, body: { z: 4 }, armF: { z: 30 }, foreF: { z: 40 }, armB: { z: 24 }, foreB: { z: 36 }, bodyY: -0.78 },
  slump: { body: { z: -10 }, head: { z: -20 }, armF: { z: 2 }, foreF: { z: 4 }, armB: { z: -2 }, foreB: { z: 4 } },
  shrug: { armF: { z: 22 }, foreF: { z: 75 }, armB: { z: 18 }, foreB: { z: 70 }, head: { z: 8 }, bodyY: 0.04 },
  think: { armF: { z: 38 }, foreF: { z: 118 }, armB: { z: 30 }, foreB: { z: 70 }, head: { z: 8 } },
  point: { armF: { z: 88 }, foreF: { z: 4 }, head: { z: 3 }, armB: { z: -4 }, foreB: { z: 10 } },
  phone: { armF: { z: 28 }, foreF: { z: 82 }, head: { z: -18 }, armB: { z: -2 }, foreB: { z: 12 } },
  pockets: { armF: { z: -6 }, foreF: { z: -8 }, armB: { z: 6 }, foreB: { z: -6 } },
  facepalm: { armF: { z: 48 }, foreF: { z: 128 }, head: { z: -14 }, body: { z: -4 } },
  lookUp: { head: { z: 20 }, body: { z: 3 }, ...REST },
  lookDown: { head: { z: -20 }, ...REST },
  lookLeft: { lookBack: 1, head: { z: 3 }, ...REST },        // looks behind: the head card turns round
  lookRight: { head: { z: 10 }, body: { z: 2 }, ...REST },    // looks ahead and up
  lookBack: { lookBack: 1, head: { z: 3 }, ...REST },
  shy: { head: { z: -14 }, armF: { z: 10 }, foreF: { z: 60 }, armB: { z: 8 }, foreB: { z: 55 }, body: { z: -3 } },
  hug: { armF: { z: 78 }, foreF: { z: 40 }, armB: { z: 74 }, foreB: { z: 44 } },
  reach: { armF: { z: 112 }, foreF: { z: 8 }, armB: { z: 150 }, foreB: { z: 6 }, head: { z: 16 } },
  startled: { armF: { z: 40 }, foreF: { z: 70 }, armB: { z: 34 }, foreB: { z: 64 }, body: { z: 6 }, head: { z: 8 }, bodyY: 0.08 },
  bow: { body: { z: -32 }, head: { z: -8 }, armF: { z: 20 }, foreF: { z: 6 }, armB: { z: 16 }, foreB: { z: 6 } },
};

/**
 * Build a human cut-out. spec: {
 *   name, height (world units, 3.6 = the papercraft hero), build: 'm' | 'f',
 *   skin, hair, lips, iris, brows?,  hairStyle: 'short' | 'shoulder',
 *   outfit: { top, topInner, bottom, shoes, sole, sleeves: 'rolled' | 'long', skirt: false | colour, buttons }
 * }
 */
export function buildHuman2D(H, spec) {
  const THREE = H.THREE, S = spec, O = S.outfit, f = S.build === 'f';
  const k = (S.height || 3.6) / 3.6;                              // drawn at a 3.6 height, then scaled
  const shade = (c, a = -0.14) => P2.shade(c, a);
  const backOf = (c) => P2.shade(c, -0.15);                        // the far limbs, a step darker: depth in one plane
  const skinS = shade(S.skin, -0.12), skinD = shade(S.skin, -0.24), skinL = shade(S.skin, 0.07);
  const brows = S.brows || shade(S.hair, -0.05), INK = '#2a1e18';
  const g = new THREE.Group(); g.name = S.name;
  const flip = new THREE.Group(); g.add(flip);
  const hips = new THREE.Group(); flip.add(hips);
  const T = 0.035;
  // a drawn part in its own local coordinates (the joint at the origin), cut and printed: returns a placed card
  // Every part prints smooth (no speckle, a quiet tooth, half the paper's mottle): the full card grain reads as blotches
  // on a figure at close range (and the look, cast/_sheet/reference-faces.png, is flat colour). skin: true is smoother
  // still (faces, neck, hair); clothes keep a touch more grain so they still read as card
  const part = (parent, draw, { x0, x1, y0, y1, res = 220, ppu = 200, seed = 1, z = 0, name = '', back = 'mirror', at = [0, 0], skin = false }) => {
    const pad = 0.05, w = 2 * Math.max(Math.abs(x0), Math.abs(x1)) + 2 * pad, h = y1 - y0 + 2 * pad, shift = pad - y0;
    const [pts, paint] = P2.drawnPiece((gg, ink) => { gg.save(); gg.translate(0, shift); draw(gg, ink); gg.restore(); }, { w, h, res, name, finish: false, layer: skin ? { lip: 0.2, shadow: 0.35, shade: 0.3, depth: 0.4 } : { lip: 0.3, shadow: 0.55, shade: 0.6, depth: 0.5 } });
    const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.009, pxPerUnit: ppu, seed, back, folds: [], ink: '#3a2318', keyline: { widthPx: 0.0034 * ppu, alpha: 0.85, misregPx: [0, 0] }, ...(skin ? { tooth: 0.08, normalScale: 0.06, sheetStrength: 0.35 } : { tooth: 0.14, normalScale: 0.12, sheetStrength: 0.5 }) });
    m.position.set(at[0], at[1] - shift, z); m.name = name; parent.add(m); return m;
  };
  const pivot = (parent, x, y, z, name) => { const p = new THREE.Group(); p.position.set(x, y, z); p.name = name; parent.add(p); return p; };
  // smooth closed outline through points (Catmull-Rom as quadratic midpoints)
  const blob = (gg, pts) => { gg.beginPath(); const n = pts.length; for (let i = 0; i <= n; i++) { const a = pts[i % n], b = pts[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (i === 0) gg.moveTo(m[0], m[1]); else gg.quadraticCurveTo(a[0], a[1], m[0], m[1]); } gg.closePath(); gg.fill(); };
  const band = (gg, pts, w) => { const L = [], R = []; for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ww = typeof w === 'function' ? w(i / (pts.length - 1)) : w; L.push([pts[i][0] - dy / l * ww / 2, pts[i][1] + dx / l * ww / 2]); R.push([pts[i][0] + dy / l * ww / 2, pts[i][1] - dx / l * ww / 2]); } D.poly(gg, [...L, ...R.reverse()]); };
  const curve = (p0, p1, p2, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; });
  const limb = (gg, top, bot, len) => { const r = top / 2; gg.beginPath(); gg.moveTo(-bot / 2, 0.02); gg.quadraticCurveTo(-bot / 2, 0, -bot / 2 + 0.02, 0); gg.lineTo(bot / 2 - 0.02, 0); gg.quadraticCurveTo(bot / 2, 0, bot / 2 + 0.005, 0.02); gg.quadraticCurveTo(r + 0.012, len * 0.55, r, len); gg.arc(0, len, r, 0, Math.PI, false); gg.quadraticCurveTo(-r - 0.01, len * 0.5, -bot / 2, 0.02); gg.closePath(); gg.fill(); };

  // ---- body geometry (a 3.6 man; the woman narrower at the shoulders, wider at the hip) -------------------------------
  const HIP = 1.84, SH = 2.88, NECK = [0.04, 3.0];
  const W = f ? { sF: 0.27, sB: -0.26, cF: 0.33, cB: -0.26, wF: 0.2, wB: -0.22, hF: 0.29, hB: -0.32 }
              : { sF: 0.33, sB: -0.32, cF: 0.34, cB: -0.3, wF: 0.27, wB: -0.26, hF: 0.28, hB: -0.29 };
  const Z = { hairBack: -0.2, armB: -0.14, legB: -0.08, body: 0, legF: 0.05, skirt: 0.09, head: 0.12, armF: 0.17 };

  // ---- legs: thigh (hip -> knee) and shin + shoe (knee -> floor); the knee bends -------------------------------------
  const THIGH = 0.86, SHIN = 0.98;
  const legs = {};
  for (const side of ['B', 'F']) {
    const col = side === 'F' ? O.bottom : backOf(O.bottom), shoe = side === 'F' ? O.shoes : backOf(O.shoes), sk = side === 'F' ? S.skin : backOf(S.skin);
    const hp = pivot(hips, side === 'F' ? 0.05 : -0.06, HIP, Z['leg' + side], 'leg' + side);
    part(hp, (gg, ink) => { gg.fillStyle = ink(f && O.skirt ? sk : col); limb(gg, f ? 0.32 : 0.34, f ? 0.17 : 0.2, THIGH); }, { x0: -0.2, x1: 0.2, y0: 0, y1: THIGH + 0.2, seed: 600 + (side === 'F'), at: [0, -THIGH], name: 'thigh ' + side });
    const kn = pivot(hp, 0, -THIGH, 0.004, 'shin' + side);
    part(kn, (gg, ink) => {
      gg.fillStyle = ink(f && O.skirt ? sk : col); limb(gg, f ? 0.18 : 0.21, f ? 0.1 : 0.14, SHIN);
      gg.fillStyle = ink(shoe); blob(gg, [[-0.08, 0.13], [0.04, 0.15], [0.13, 0.09], [0.24, 0.05], [0.25, 0.0], [-0.09, 0.0], [-0.11, 0.05]]);
      if (O.sole) { gg.fillStyle = ink(O.sole); D.rect(gg, -0.1, 0, 0.35, 0.035, 0.015); }
      if (!f) { gg.fillStyle = ink(shade(col, -0.12), 'print'); D.rect(gg, -0.07, 0.17, 0.15, 0.03); }    // the trouser hem
    }, { x0: -0.15, x1: 0.27, y0: 0, y1: SHIN + 0.1, seed: 610 + (side === 'F'), at: [0, -SHIN], name: 'shin ' + side });
    legs['leg' + side] = hp; legs['shin' + side] = kn;
  }

  // ---- the body: torso + pelvis + neck on one card, pivot at the hip joint -------------------------------------------
  const body = pivot(hips, 0, HIP, 0, 'body');
  const torsoPts = [[W.sB, SH + 0.04], [-0.06, SH + 0.13], [0.12, SH + 0.12], [W.sF, SH + 0.02], [W.cF + 0.02, SH - 0.28], [W.cF, SH - 0.48], [W.wF, 2.2], [W.hF, 1.92], [W.hF - 0.02, 1.72], [0.1, 1.62], [-0.12, 1.62], [W.hB + 0.02, 1.74], [W.hB, 1.94], [W.wB, 2.22], [W.cB, SH - 0.45], [W.sB - 0.02, SH - 0.2]];
  // the neck: its own smooth skin card just behind the torso (its top hides behind the jaw)
  part(body, (gg, ink) => {
    gg.fillStyle = ink(S.skin); D.rect(gg, f ? -0.05 : -0.07, SH - 0.1, f ? 0.15 : 0.18, 0.45, 0.04);
    gg.fillStyle = ink(skinS, 'print'); D.poly(gg, [[f ? -0.05 : -0.07, SH + 0.24], [0.02, SH + 0.26], [0.06, SH + 0.08], [f ? -0.05 : -0.07, SH + 0.02]]);
  }, { x0: -0.12, x1: 0.15, y0: SH - 0.12, y1: SH + 0.37, res: 160, ppu: 300, seed: 619, z: -0.03, at: [0, -HIP], name: 'neck', skin: true });
  part(body, (gg, ink) => {
    // trousers / skirt top at the pelvis
    gg.fillStyle = ink(f && O.skirt ? O.skirt : O.bottom); blob(gg, [[W.hB, 2.02], [W.hF, 2.02], [W.hF + 0.01, 1.8], [0.1, 1.6], [-0.12, 1.6], [W.hB + 0.01, 1.8]]);
    // the inner layer (tee / blouse), then the open outer layer over it
    gg.fillStyle = ink(O.topInner); blob(gg, torsoPts.map(([x, y]) => [x, Math.max(y, f ? 1.98 : 1.9)]));
    gg.fillStyle = ink(O.top);
    const open = f ? 0.07 : 0.1;
    blob(gg, [[W.sB, SH + 0.04], [-0.06, SH + 0.13], [0.0, SH + 0.1], [W.cF - open - 0.06, SH - 0.2], [W.cF - open, 2.3], [W.wF - open + 0.04, f ? 1.86 : 1.88], [W.hB + 0.03, f ? 1.86 : 1.88], [W.wB, 2.22], [W.cB, SH - 0.45], [W.sB - 0.02, SH - 0.2]]);
    blob(gg, [[0.14, SH + 0.1], [W.sF, SH + 0.02], [W.cF + 0.02, SH - 0.28], [W.cF, SH - 0.48], [W.wF + 0.005, 2.2], [W.hF - 0.01, f ? 1.88 : 1.9], [W.cF - 0.05, f ? 1.86 : 1.88], [W.cF - 0.05, 2.3], [0.17, SH - 0.2]]);
    // collar / neckline
    gg.fillStyle = ink(shade(O.top, 0.1)); D.poly(gg, [[-0.06, SH + 0.13], [0.02, SH + 0.1], [0.07, SH - 0.12], [-0.02, SH + 0.02]]);
    gg.fillStyle = ink(shade(O.topInner, -0.1), 'print'); D.poly(gg, [[0.0, SH + 0.1], [0.12, SH + 0.1], [0.08, SH + 0.02]]);
    // print details: seams, buttons, a pocket, a belt
    gg.fillStyle = ink(shade(O.top, -0.25), 'print');
    D.rect(gg, W.cF - open - 0.012, 1.9, 0.012, SH - 1.9 - 0.2);
    if (!f) { D.rect(gg, -0.12, SH - 0.44, 0.13, 0.012); D.rect(gg, -0.12, SH - 0.44, 0.012, 0.13); D.rect(gg, 0.0, SH - 0.44, 0.012, 0.13); }
    if (O.buttons) { gg.fillStyle = ink(O.buttons, 'print'); for (let y = SH - 0.25; y > 2.0; y -= 0.16) D.ell(gg, W.cF - open - 0.03, y, 0.016, 0.016); }
    if (!O.skirt) { gg.fillStyle = ink(shade(O.bottom, -0.25), 'print'); D.rect(gg, W.hB + 0.02, 1.95, W.hF - W.hB - 0.03, 0.035); gg.fillStyle = ink('#b9a27a', 'print'); D.rect(gg, W.hF - 0.06, 1.947, 0.04, 0.04); }
    gg.fillStyle = ink(shade(O.top, -0.18), 'print'); D.rect(gg, W.wB + 0.03, 2.25, 0.012, 0.5);          // the side seam
  }, { x0: -0.38, x1: 0.38, y0: 1.58, y1: SH + 0.3, res: 220, ppu: 220, seed: 620, at: [0, -HIP], name: 'torso' });

  // ---- the skirt (a layer over the thighs, swinging a little with the walk) ------------------------------------------
  let skirt = null;
  if (O.skirt) {
    skirt = pivot(hips, 0, 2.0, Z.skirt, 'skirt');
    part(skirt, (gg, ink) => {
      gg.fillStyle = ink(O.skirt); blob(gg, [[W.hB + 0.02, 0.02], [W.hF + 0.0, 0.02], [W.hF + 0.08, -0.7], [0.44, -1.34], [0.36, -1.4], [-0.3, -1.4], [-0.4, -1.32], [W.hB - 0.07, -0.7]]);
      gg.fillStyle = ink(shade(O.skirt, -0.14)); for (const x of [-0.18, 0.06, 0.26]) D.poly(gg, [[x - 0.02, -0.45], [x + 0.02, -0.45], [x + 0.07 + x * 0.25, -1.38], [x - 0.02 + x * 0.25, -1.38]]);
      gg.fillStyle = ink(shade(O.skirt, 0.12)); D.rect(gg, W.hB + 0.02, -0.06, W.hF - W.hB - 0.02, 0.08, 0.02);   // waistband
    }, { x0: -0.46, x1: 0.46, y0: -1.42, y1: 0.06, res: 200, ppu: 180, seed: 630, name: 'skirt' });
  }

  // ---- arms: upper arm (shoulder -> elbow) and forearm + hand (elbow -> fingertips) ---------------------------------
  const UPPER = 0.56, FORE = 0.48;
  const arms = {};
  for (const side of ['B', 'F']) {
    const top = side === 'F' ? shade(O.top, 0.04) : backOf(O.top), sk = side === 'F' ? S.skin : backOf(S.skin);
    const sh = pivot(body, side === 'F' ? 0.05 : -0.08, SH - HIP - 0.04, Z['arm' + side], 'arm' + side);
    part(sh, (gg, ink) => { gg.fillStyle = ink(top); limb(gg, f ? 0.17 : 0.22, f ? 0.13 : 0.17, UPPER); gg.fillStyle = ink(shade(top, -0.2), 'print'); D.rect(gg, -0.005, 0.08, 0.012, UPPER - 0.2); }, { x0: -0.14, x1: 0.14, y0: 0, y1: UPPER + 0.14, seed: 640 + (side === 'F'), at: [0, -UPPER], name: 'upper arm ' + side });
    const el = pivot(sh, 0, -UPPER, 0.004, 'fore' + side);
    part(el, (gg, ink) => {
      const rolled = O.sleeves === 'rolled';
      gg.fillStyle = ink(rolled ? sk : top); limb(gg, f ? 0.13 : 0.16, f ? 0.09 : 0.11, FORE);
      if (rolled) { gg.fillStyle = ink(shade(top, 0.08)); D.rect(gg, -0.095, FORE - 0.11, 0.19, 0.12, 0.04); }
      else { gg.fillStyle = ink(shade(top, 0.1)); D.rect(gg, -0.06, 0.0, 0.12, 0.06, 0.02); }
      // the hand: palm and fingers, the thumb forward (+x)
      gg.fillStyle = ink(sk); blob(gg, [[-0.055, 0.02], [0.05, 0.03], [0.07, -0.06], [0.06, -0.15], [0.02, -0.19], [-0.04, -0.17], [-0.065, -0.08]]);
      D.poly(gg, [[0.04, -0.01], [0.1, -0.06], [0.105, -0.1], [0.06, -0.08]]);
      gg.fillStyle = ink(shade(sk, -0.18), 'print'); D.rect(gg, -0.02, -0.16, 0.008, 0.07); D.rect(gg, 0.015, -0.16, 0.008, 0.07);
    }, { x0: -0.12, x1: 0.12, y0: -0.21, y1: FORE + 0.08, res: 260, ppu: 240, seed: 650 + (side === 'F'), at: [0, -FORE], name: 'forearm ' + side });
    arms['arm' + side] = sh; arms['fore' + side] = el;
  }

  // ---- the head: long hair behind the body (if any), replacement faces, then hair + ear in front ---------------------
  // The look (cast/_sheet/reference-faces.png): a storybook cut-out, not an anatomical head. A three-quarter face wide
  // enough for both eyes; the profile a smooth line (no nose bump: the nose is a small hooked stroke inside the face);
  // a clean round jaw to a soft chin; big eyes, irises filling most of the eye with two catch-lights; tapered brows;
  // a short mouth; the ear in front of the hair. Flat smooth skin and a thin dark key line round every piece.
  const head = pivot(body, NECK[0], NECK[1] - HIP, Z.head, 'head');
  const skull = f
    ? [[-0.26, 0.43], [-0.236, 0.523], [-0.153, 0.597], [-0.024, 0.615], [0.105, 0.597], [0.185, 0.535], [0.213, 0.46], [0.219, 0.4], [0.222, 0.329], [0.224, 0.27], [0.217, 0.205], [0.198, 0.148], [0.165, 0.106], [0.12, 0.082], [0.07, 0.078], [0.012, 0.098], [-0.04, 0.136], [-0.078, 0.18], [-0.12, 0.226], [-0.19, 0.274], [-0.246, 0.339]]
    : [[-0.26, 0.43], [-0.236, 0.523], [-0.153, 0.597], [-0.024, 0.615], [0.105, 0.597], [0.188, 0.532], [0.217, 0.458], [0.222, 0.394], [0.225, 0.32], [0.226, 0.265], [0.221, 0.209], [0.208, 0.158], [0.185, 0.117], [0.148, 0.088], [0.103, 0.076], [0.05, 0.085], [-0.006, 0.11], [-0.061, 0.148], [-0.1, 0.19], [-0.135, 0.228], [-0.19, 0.274], [-0.246, 0.339]];
  const EY = f ? 0.309 : 0.302;
  // eyes: [x, half width, half height, inward] (inward: the side toward the nose; the far eye's inner corner is -x)
  const EYES = [[f ? 0.062 : 0.059, 0.04, 0.034, 1], [f ? 0.184 : 0.179, 0.025, 0.032, -1]];
  const NOSE = f ? [[0.165, 0.283], [0.186, 0.248], [0.176, 0.234], [0.162, 0.231]] : [[0.156, 0.285], [0.18, 0.247], [0.17, 0.231], [0.153, 0.228]];
  const lipLine = shade(S.lips, -0.3), KEY = '#3a2318';
  const faceArt = (kind) => (gg, ink) => {
    gg.fillStyle = ink(S.skin); blob(gg, skull);
    // cheeks only warm up when the face does (a resting blush reads as a rash at close range)
    const blush = (x, y, rx, ry, a) => { if (a <= 0) return; ink('', 'print'); const gr = gg.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, `rgba(214,104,96,${a})`); gr.addColorStop(1, 'rgba(214,104,96,0)'); gg.fillStyle = gr; D.ell(gg, x, y, rx, ry); };
    const warm = { smile: 1, laugh: 1.3, surprised: 0.5 }[kind] || (f ? 0.35 : 0);
    blush(0.035, 0.225, 0.06, 0.038, (f ? 0.26 : 0.16) * warm); blush(0.2, 0.228, 0.026, 0.024, (f ? 0.2 : 0.12) * warm);
    // the nose: one hooked stroke from beside the far eye down to the nostril
    gg.fillStyle = ink(shade(S.skin, -0.42), 'print');
    band(gg, curve(NOSE[0], [NOSE[1][0] + 0.004, NOSE[1][1] + 0.012], NOSE[1], 10), (t) => 0.0045 + t * 0.003);
    band(gg, curve(NOSE[1], [NOSE[1][0] + 0.002, NOSE[2][1]], NOSE[3], 8), (t) => 0.0075 - t * 0.004);
    const browY = { neutral: 0, smile: 0.004, laugh: 0.01, sad: -0.004, surprised: 0.026, worried: 0.008, annoyed: -0.012, blink: 0 }[kind];
    // the upper lid's droop at the outer and inner corner (0 = open, 1 = shut): sad droops outward, annoyed is flat and
    // heavy; smile: the cheek pushes the lower lid up. null = closed
    const lid = { neutral: [0.1, 0.06], smile: [0.16, 0.14], sad: [0.34, 0.0], worried: [0.14, 0.02], annoyed: [0.5, 0.48], surprised: [0, 0] }[kind];
    for (const [i, [ex, ew, eh0, io]] of EYES.entries()) {
      const eh = eh0 * (kind === 'surprised' ? 1.12 : 1), ey = EY, xo = ex - io * ew, xi = ex + io * ew;   // outer, inner corner
      if (lid) {
        const eye = new Path2D(); eye.ellipse(ex, ey, ew, eh, 0, 0, Math.PI * 2);
        gg.save(); gg.clip(eye);
        gg.fillStyle = ink('#f8f4ec', 'print'); D.ell(gg, ex, ey, ew, eh);
        const ir = Math.min(eh * 0.92, ew * (i ? 0.92 : 0.7)) * (kind === 'surprised' ? 0.78 : 1), ix = ex + ew * (i ? 0.06 : 0.2), iy = ey - eh * (kind === 'sad' ? 0.28 : 0.04);
        gg.fillStyle = ink(S.iris || '#4a2e1c', 'print'); D.ell(gg, ix, iy, ir, ir);
        gg.fillStyle = ink(shade(S.iris || '#4a2e1c', -0.3), 'print'); band(gg, curve([ix - ir * 0.9, iy + ir * 0.3], [ix, iy + ir * 1.2], [ix + ir * 0.9, iy + ir * 0.3]), ir * 0.35);   // the lid's shadow on the iris
        gg.fillStyle = ink('#120b07', 'print'); D.ell(gg, ix + ir * 0.06, iy, ir * 0.48, ir * 0.48);
        gg.fillStyle = ink('#fffbf4', 'print'); D.ell(gg, ix - ir * 0.3, iy + ir * 0.34, ir * 0.27, ir * 0.27); D.ell(gg, ix + ir * 0.38, iy - ir * 0.36, ir * 0.11, ir * 0.11);
        const yo = ey + eh * (1 - 2 * lid[0]), yi = ey + eh * (1 - 2 * lid[1]);
        gg.fillStyle = ink(S.skin, 'print'); D.poly(gg, [[xo - io * ew * 0.2, yo], [xi + io * ew * 0.2, yi], [xi + io * ew * 0.2, ey + eh * 2], [xo - io * ew * 0.2, ey + eh * 2]]);
        if (kind === 'smile') { gg.fillStyle = ink(S.skin, 'print'); D.ell(gg, ex, ey - eh * 1.5, ew * 1.4, eh * 0.85); }
        gg.restore();
        // the lash line: thick at the outer corner, thinning to the inner one, with a small flick outward
        const yom = Math.min(ey + eh * 0.95, yo), yim = Math.min(ey + eh * 0.95, yi), lift = lid[0] < 0.3 && lid[1] < 0.3 ? eh * 0.62 : eh * 0.1;
        gg.fillStyle = ink(KEY, 'print');
        band(gg, curve([xo - io * ew * 0.08, yom - eh * 0.12], [ex, (yom + yim) / 2 + lift], [xi + io * ew * 0.02, yim - eh * 0.2]), (t) => (f ? 0.012 : 0.0105) * (1.15 - t * 0.65));
        band(gg, [[xo, yom - eh * 0.05], [xo - io * ew * (f ? 0.42 : 0.26), yom + eh * (f ? 0.36 : 0.2)]], f ? 0.0085 : 0.007);
        if (kind === 'smile') { gg.fillStyle = ink(skinS, 'print'); band(gg, curve([ex - ew * 0.85, ey - eh * 0.72], [ex, ey - eh * 1.02], [ex + ew * 0.85, ey - eh * 0.72]), 0.005); }
      } else {   // closed: laugh arcs up (the cheeks pushing), blink arcs down (the lid's edge)
        gg.fillStyle = ink(KEY, 'print');
        if (kind === 'laugh') band(gg, curve([ex - ew, ey - eh * 0.4], [ex, ey + eh * 0.85], [ex + ew, ey - eh * 0.4]), f ? 0.012 : 0.011);
        else { band(gg, curve([ex - ew * 1.05, ey], [ex, ey - eh * 0.65], [ex + ew * 1.05, ey]), f ? 0.012 : 0.011); band(gg, [[xo, ey], [xo - io * ew * (f ? 0.36 : 0.22), ey + eh * 0.2]], 0.007); }
      }
      // the brow: arched and tapered (thick at the inner end); worry raises the inner end, annoyance lowers it
      gg.fillStyle = ink(brows, 'print');
      const bi = ex + io * ew * 1.02, bo = ex - io * ew * 1.12, by = ey + eh0 + 0.034 + browY, tilt = { sad: 0.022, worried: 0.018, annoyed: -0.018, surprised: 0.004 }[kind] || 0;
      band(gg, curve([bo, by - 0.01], [(bi + bo) / 2, by + 0.012], [bi, by + tilt]), (t) => (f ? 0.0115 : 0.016) * (i ? 0.9 : 1) * (0.45 + t * 0.6));
    }
    // the mouth: short, under the nose, the far half foreshortened
    const mx = f ? 0.153 : 0.138, my = f ? 0.176 : 0.179, L = f ? 0.033 : 0.034, R = f ? 0.035 : 0.031;
    if (kind === 'laugh') {
      gg.fillStyle = ink('#6a2626', 'print'); blob(gg, [[mx - L, my + 0.01], [mx, my + 0.014], [mx + R, my + 0.012], [mx + R * 0.8, my - 0.018], [mx, my - 0.042], [mx - L * 0.8, my - 0.022]]);
      gg.fillStyle = ink('#c86a62', 'print'); D.ell(gg, mx - 0.002, my - 0.03, 0.02, 0.009);
      gg.fillStyle = ink('#f7f2e8', 'print'); blob(gg, [[mx - L * 0.8, my + 0.01], [mx + R * 0.8, my + 0.012], [mx + R * 0.7, my - 0.002], [mx - L * 0.7, my - 0.002]]);
    } else if (kind === 'surprised') {
      gg.fillStyle = ink('#6a2626', 'print'); D.ell(gg, mx, my - 0.008, 0.015, 0.021);
    } else {
      const curl = { neutral: 0.006, smile: 0.017, sad: -0.012, worried: -0.005, annoyed: -0.002, blink: 0.006 }[kind];
      const skew = kind === 'annoyed' ? 0.007 : 0;
      const line = curve([mx - L, my + curl + skew], [mx, my - curl * 0.9], [mx + R, my + curl * 0.8 - skew]);
      if (f) {   // a small pink mouth: fuller lower lip, a thin upper one with a soft bow
        gg.fillStyle = ink(S.lips, 'print');
        band(gg, curve([mx - L * 0.92, my + curl + skew - 0.002], [mx, my - curl * 0.9 - 0.02], [mx + R * 0.92, my + curl * 0.8 - skew - 0.002]), (t) => 0.016 * Math.pow(Math.sin(Math.PI * t), 0.75));
        band(gg, [[mx - L * 0.9, my + curl + skew + 0.002], [mx - 0.004, my - curl * 0.5 + 0.009], [mx + 0.004, my - curl * 0.5 + 0.007], [mx + 0.012, my - curl * 0.5 + 0.009], [mx + R * 0.9, my + curl * 0.8 - skew + 0.002]], 0.007);
      }
      gg.fillStyle = ink(f ? lipLine : shade(S.lips, -0.12), 'print'); band(gg, line, (t) => (f ? 0.0045 : 0.0075) * (0.6 + Math.sin(Math.PI * t) * 0.5));
      if (kind === 'smile' && !f) { gg.fillStyle = ink(skinS, 'print'); band(gg, curve([mx - L - 0.003, my + curl + 0.01], [mx - L - 0.01, my + curl], [mx - L - 0.004, my + curl - 0.01]), 0.004); }
    }
  };
  // the ear (printed on the hair card, in front of the hair): a rounded shell, the lobe narrower, one inner fold
  const EAR = f ? [-0.115, 0.25] : [-0.142, 0.26];
  const earArt = (gg, ink) => {
    const [cx, cy] = EAR, e = (pts) => pts.map(([x, y]) => [cx + x, cy + y]);
    gg.fillStyle = ink(S.skin); blob(gg, e([[0.036, 0.046], [0.0, 0.058], [-0.036, 0.042], [-0.045, 0.004], [-0.033, -0.032], [-0.008, -0.054], [0.022, -0.05], [0.038, -0.02], [0.042, 0.02]]));
    gg.fillStyle = ink(skinS, 'print'); blob(gg, e([[0.02, 0.03], [-0.012, 0.036], [-0.024, 0.01], [-0.012, -0.022], [0.012, -0.03], [0.026, -0.004]]));
    gg.fillStyle = ink(shade(S.skin, -0.34), 'print'); band(gg, e(curve([0.02, 0.036], [-0.03, 0.044], [-0.016, -0.028])), (t) => 0.007 * (1 - t * 0.5));
  };
  if (S.hairStyle === 'shoulder') {   // long hair falls behind the head and shoulders (its own card, behind the body)
    part(head, (gg, ink) => {
      gg.fillStyle = ink(S.hair); blob(gg, [[-0.12, 0.52], [-0.24, 0.44], [-0.285, 0.3], [-0.295, 0.12], [-0.305, -0.02], [-0.29, -0.12], [-0.24, -0.14], [-0.18, -0.06], [-0.14, 0.06], [-0.12, 0.2], [-0.06, 0.36]]);
      gg.fillStyle = ink(shade(S.hair, 0.13), 'print'); for (const x of [-0.26, -0.21, -0.165]) band(gg, curve([x + 0.04, 0.36], [x - 0.02, 0.12], [x + 0.005, -0.1]), (t) => 0.009 * (1 - t * 0.6));
    }, { x0: -0.32, x1: 0.32, y0: -0.16, y1: 0.56, res: 300, ppu: 300, seed: 660, z: Z.hairBack - Z.head, name: 'hair back', skin: true });
  }
  const faces = {};
  FACES.forEach((kind, i) => { faces[kind] = part(head, faceArt(kind), { x0: -0.28, x1: 0.28, y0: 0.05, y1: 0.64, res: 420, ppu: 460, seed: 670 + i, name: 'face ' + kind, skin: true }); faces[kind].visible = kind === 'neutral'; });
  part(head, (gg, ink) => {
    gg.fillStyle = ink(S.hair);
    if (S.hairStyle === 'shoulder') {   // a side part high on the crown, swept down over the forehead's front corner;
      // the far side frames the face down past the ear
      blob(gg, [[0.232, 0.41], [0.232, 0.46], [0.222, 0.536], [0.178, 0.598], [0.067, 0.632], [-0.075, 0.625], [-0.175, 0.6], [-0.252, 0.53], [-0.282, 0.43], [-0.284, 0.34], [-0.276, 0.24], [-0.23, 0.14], [-0.16, 0.12], [-0.11, 0.17], [-0.088, 0.25], [-0.07, 0.29], [-0.058, 0.34], [-0.02, 0.41], [0.04, 0.462], [0.088, 0.482], [0.15, 0.455], [0.2, 0.43]]);
      gg.fillStyle = ink(shade(S.hair, 0.13), 'print');
      band(gg, curve([-0.19, 0.5], [0.0, 0.6], [0.2, 0.47], 16), (t) => 0.011 * Math.sin(Math.PI * (0.1 + 0.8 * t)));
      band(gg, curve([-0.23, 0.44], [-0.21, 0.3], [-0.2, 0.15], 12), (t) => 0.009 * Math.sin(Math.PI * (0.1 + 0.8 * t)));
    } else {   // short and neat: full on the crown, a fringe swept across, a sideburn in front of the ear, down to the nape
      blob(gg, [[-0.115, 0.165], [-0.19, 0.19], [-0.236, 0.283], [-0.262, 0.375], [-0.252, 0.468], [-0.2, 0.56], [-0.107, 0.615], [-0.006, 0.63], [0.105, 0.61], [0.185, 0.564], [0.228, 0.502], [0.242, 0.45], [0.234, 0.422], [0.19, 0.432], [0.124, 0.418], [0.059, 0.394], [0.004, 0.362], [-0.033, 0.318], [-0.048, 0.265], [-0.054, 0.222], [-0.076, 0.232], [-0.092, 0.29], [-0.112, 0.23]]);
      gg.fillStyle = ink(shade(S.hair, 0.16), 'print');
      for (const [a, b, c] of [[[-0.22, 0.43], [-0.14, 0.52], [0.0, 0.545]], [[-0.19, 0.505], [-0.06, 0.575], [0.114, 0.572]], [[-0.03, 0.47], [0.06, 0.5], [0.15, 0.497]]]) band(gg, curve(a, b, c, 14), (t) => 0.011 * Math.sin(Math.PI * (0.08 + 0.84 * t)));
    }
    earArt(gg, ink);
  }, { x0: -0.29, x1: 0.29, y0: 0.08, y1: 0.66, res: 420, ppu: 460, seed: 690, z: 0.03, name: 'hair', skin: true });

  g.scale.setScalar(k);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = o.name !== 'neck'; } });   // the neck's shade is printed: the head's dithered shadow on it reads as speckle
  const joints = { hips, body, head, ...arms, ...legs };
  if (skirt) joints.skirt = skirt;
  return {
    name: S.name, kind: '2d', human: true, group: g, flip, faces, side: 1, joints, poses: HUMAN_POSES,
    legLen: THIGH * k, stepLen: (f ? 0.34 : 0.38) * 3.6 * k, height: 3.6 * k, walkSpeed: 1.9 * 3.6 * k, aimY: 2.9 * k,
  };
}
