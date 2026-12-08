// SET: Paper Meadow. A spring meadow hamlet: a footpath winding through, two cottages, round trees, hedges and
// flowers, a fence, far hills; butterflies, chimney smoke, cloud shadows, a few birds. A neutral, friendly stage for
// blocking and for stories that need "somewhere ordinary". It keeps a STAGE clear for the actors: a clearing on the
// path in front of the camera (stage: [x, z, r]) and anything the episode passes in `keep`.
//
// The set contract (sets/README.md): export meta, harness (createHarness options), build(H, { seen, keep, seed })
// returning { path, pathAt, spots, life }. The episode decides the camera; the set fills only what the film sees.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, boxFold } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';

const D = P2.draw2;
export const C = {
  ground: '#d5d7b2', groundD: '#c4c99c', groundL: '#e2e2c4', path: '#ece2c6', pathEdge: '#b9b48a',
  leaf: '#6f9a4e', leafL: '#9ab866', leafD: '#4f7a44', blossom: '#e88a8a', butter: '#f0c75a', sky: '#9fc1d0',
  wall: '#f1e6cf', wallB: '#e9dcc0', roofA: '#c8644a', roofB: '#6a7fa8', door: '#4f6f8a', trunk: '#7a5236',
  stone: '#a8a294', wood: '#b07a48', ink: '#2b2420', leak: '#8a5a32', haze: '#d4dcc4', glass: '#f2c46a',
};
export const meta = { name: 'paper-meadow', palette: C, stage: [0, 0, 3.5] };

export const harness = {
  ground: C.ground, stock: '#f4efe2', bounds: { x0: -70, x1: 70, z0: -64, z1: 40 },
  light: { key: '#ffe6c2', keyIntensity: 3.0, keyDir: [-0.78, 1.0, 0.42], fill: '#e6e0d0', fillIntensity: 0.9, fillDir: [0.4, 0.55, 1.0],
    sky: '#f4ecd8', ground: '#a8a078', skyIntensity: 0.45, leak: C.leak },
  lens: { haze: C.haze, hazeStart: 40, hazeEnd: 110, hazeAmount: 0.28, saturation: 0.96, exposure: 0.84, contrast: 1.12, vignette: 0.05 },
};

// the footpath: enters lower right, crosses the stage at (0, 0), leaves upper left
const PATH = P2.pathLine([[46, 22], [30, 14], [16, 6], [6, 1.5], [0, 0], [-8, -2.5], [-18, -8], [-28, -16], [-42, -24], [-60, -30]], { step: 0.4 });
const PP = PATH.pts, PS = [0];
for (let i = 1; i < PP.length; i++) PS.push(PS[i - 1] + Math.hypot(PP[i][0] - PP[i - 1][0], PP[i][1] - PP[i - 1][1]));
/** A point on the path by arc length from its lower-right end: { x, z, tx, tz } (unit tangent). */
export const pathAt = (s) => {
  s = Math.max(0, Math.min(PS[PS.length - 1] - 1e-3, s));
  let i = 1; while (PS[i] < s) i++;
  const k = (s - PS[i - 1]) / (PS[i] - PS[i - 1]), [ax, az] = PP[i - 1], [bx, bz] = PP[i], L = Math.hypot(bx - ax, bz - az) || 1;
  return { x: ax + (bx - ax) * k, z: az + (bz - az) * k, tx: (bx - ax) / L, tz: (bz - az) / L };
};
const pathDist = (x, z) => { let d = 1e9; for (let i = 0; i < PP.length; i += 2) d = Math.min(d, Math.hypot(x - PP[i][0], z - PP[i][1])); return d; };
export const path = PP;

export function build(H, { seen = () => true, keep = [], seed = 31 } = {}) {
  let rnd = P2.rng(seed);
  const between = (a, b) => a + rnd() * (b - a);
  const popup = (pts, paint, o = {}) => H.popup(pts, paint, o);
  const kept = [[...meta.stage], ...keep];
  const mark = (x, z, r) => kept.push([x, z, r]);
  const free = (x, z, m = 0) => pathDist(x, z) > 2.2 + m && kept.every(([kx, kz, r]) => Math.hypot(x - kx, z - kz) > r + m);

  // ---- the printed ground -------------------------------------------------------------------------------------
  H.printGround(({ g, ppu, X, Z, rnd: r, washes, torn, bandOf }) => {
    washes([C.ground, C.groundD, C.groundL, '#d0d4a8', C.groundD]);
    const blob = (cx, cz, rx, rz, n = 22) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, w = 1 + 0.15 * Math.sin(a * 3 + cx) + 0.08 * Math.sin(a * 5 + cz); return [cx + Math.cos(a) * rx * w, cz + Math.sin(a) * rz * w]; });
    for (const [x, z, rx, rz, c] of [[-24, 6, 9, 5, '#c2c896'], [22, -12, 8, 4.5, '#cdd0a4'], [30, 16, 7, 4, '#c2c896'], [-6, 14, 6, 3, '#d9d6b4'], [8, -22, 10, 4, '#c2c896'], [-40, -8, 7, 4, '#cdd0a4']]) {
      torn(blob(x, z, rx, rz), P2.rgba(c, 0.8));
      for (let k = 0; k < rx * rz * 2.5; k++) { const a = r() * 6.28, rr = Math.sqrt(r()) * 0.85, px = x + Math.cos(a) * rx * rr, pz = z + Math.sin(a) * rz * rr;
        g.fillStyle = P2.rgba([C.blossom, C.butter, '#f4efe2', C.leafL][k % 4], 0.75); g.beginPath(); g.arc(X(px), Z(pz), 0.09 * ppu, 0, 7); g.fill(); }
    }
    torn(bandOf(PP, (u) => 2.2 + Math.sin(u * 37) * 0.2), C.pathEdge);
    torn(bandOf(PP, (u) => 1.8 + Math.sin(u * 41) * 0.15), C.path);
    for (let k = 0; k < 500; k++) { const p = pathAt(r() * PS[PS.length - 1]), off = (r() - 0.5) * 3, x = p.x - p.tz * off, z = p.z + p.tx * off;
      g.fillStyle = P2.rgba(k % 2 ? '#c9bc98' : '#f8f2e0', 0.7); g.beginPath(); g.ellipse(X(x), Z(z), (0.08 + r() * 0.08) * ppu, (0.05 + r() * 0.05) * ppu, r() * 3, 0, 7); g.fill(); }
  });

  // ---- pieces (each returns [pts, paint]; random values drawn BEFORE the drawing, which runs twice) ------------
  const tree = () => {
    const h = between(6.5, 8.5), leaf = [C.leaf, C.leafL, '#7fa65a'][Math.floor(rnd() * 3)], blossom = rnd() < 0.35;
    const lobes = Array.from({ length: 8 }, (_, i) => { const a = Math.PI * (0.05 + 0.9 * i / 7); return [Math.cos(a) * h * 0.26, h * 0.6 + Math.sin(a) * h * 0.2, h * (0.15 + rnd() * 0.04)]; });
    const leaves = Array.from({ length: 20 }, () => [(rnd() - 0.5) * h * 0.56, h * (0.5 + rnd() * 0.34), rnd() * 3]);
    const dots = Array.from({ length: 12 }, () => [(rnd() - 0.5) * h * 0.5, h * (0.52 + rnd() * 0.3)]);
    return P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(C.trunk); D.rect(gg, -h * 0.045, 0, h * 0.09, h * 0.5, h * 0.02); D.poly(gg, [[-h * 0.03, h * 0.36], [-h * 0.15, h * 0.5], [-h * 0.12, h * 0.52], [0, h * 0.42]]);
      gg.fillStyle = ink(P2.shade(leaf, -0.14)); D.ell(gg, 0, h * 0.62, h * 0.34, h * 0.26); for (const [x, y, rr] of lobes) D.ell(gg, x, y, rr, rr);
      gg.fillStyle = ink(leaf); D.ell(gg, -h * 0.03, h * 0.66, h * 0.27, h * 0.21);
      gg.fillStyle = ink(P2.shade(leaf, 0.2)); for (const [x, y, a] of leaves) D.ell(gg, x, y, h * 0.045, h * 0.025, a);
      gg.fillStyle = ink(blossom ? C.blossom : C.butter, 'print'); for (const [x, y] of (blossom ? dots : dots.slice(0, 4))) D.ell(gg, x, y, h * 0.02, h * 0.02);
    }, { w: h * 0.85, h: h * 0.9, name: 'tree' });
  };
  const bush = () => {
    const w = between(3.2, 4.6), col = rnd() < 0.5 ? C.leafD : C.leaf, flower = [C.blossom, C.butter, '#f4efe2'][Math.floor(rnd() * 3)];
    const bumps = Array.from({ length: 6 }, (_, i) => [(-0.4 + i * 0.16) * w, w * (0.22 + rnd() * 0.06), w * (0.14 + rnd() * 0.04)]);
    const fl = Array.from({ length: 9 }, () => [(rnd() - 0.5) * w * 0.8, w * (0.12 + rnd() * 0.22)]);
    return P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(P2.shade(col, -0.1)); D.rect(gg, -w * 0.46, 0, w * 0.92, w * 0.22, w * 0.08); for (const [x, y, rr] of bumps) D.ell(gg, x, y, rr, rr);
      gg.fillStyle = ink(P2.shade(col, 0.16)); for (const [x, y, rr] of bumps.slice(1, 5)) D.ell(gg, x - w * 0.02, y + w * 0.02, rr * 0.62, rr * 0.55);
      gg.fillStyle = ink(flower); for (const [x, y] of fl) D.ell(gg, x, y, w * 0.035, w * 0.035);
    }, { w: w * 1.1, h: w * 0.5, name: 'bush' });
  };
  const flowers = () => {
    const w = between(2.2, 3), c1 = [C.blossom, C.butter, '#b98ad0'][Math.floor(rnd() * 3)];
    const st = Array.from({ length: 7 }, (_, i) => [(-0.42 + i * 0.14) * w + (rnd() - 0.5) * 0.1, w * (0.3 + rnd() * 0.18)]);
    return P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink('#7f9c52'); D.rect(gg, -w * 0.48, 0, w * 0.96, w * 0.1, w * 0.04); for (const [x, y] of st) D.rect(gg, x - 0.035, 0, 0.07, y);
      gg.fillStyle = ink(c1); for (const [x, y] of st) D.ell(gg, x, y, w * 0.07, w * 0.07);
      gg.fillStyle = ink(C.butter, 'print'); for (const [x, y] of st) D.ell(gg, x, y, w * 0.025, w * 0.025);
    }, { w: w * 1.1, h: w * 0.62, name: 'flowers' });
  };
  const tuft = () => { const w = between(1.6, 2.4), n = 7, bl = Array.from({ length: n }, (_, i) => [(-0.4 + i * 0.8 / (n - 1)) * w, w * (0.5 + rnd() * 0.4), (i - 3) * 0.12]);
    return P2.drawnPiece((gg, ink) => { gg.fillStyle = ink('#8fa860'); D.rect(gg, -w * 0.45, 0, w * 0.9, w * 0.12, w * 0.05); for (const [x, y, a] of bl) D.ell(gg, x + Math.sin(a) * y * 0.4, y * 0.5, w * 0.07, y * 0.5, a); gg.fillStyle = ink('#b3c77e', 'print'); for (const [x, y, a] of bl) D.ell(gg, x + Math.sin(a) * y * 0.4, y * 0.55, w * 0.02, y * 0.35, a); }, { w: w * 1.2, h: w, name: 'tuft' }); };
  const rock = () => { const w = between(1.8, 2.8), pts = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 8; return [Math.cos(a) * w * 0.5, Math.max(0, Math.sin(a)) * w * (0.42 + rnd() * 0.12)]; });
    return P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(C.stone); D.poly(gg, pts); gg.fillStyle = ink(P2.shade(C.stone, 0.15)); D.poly(gg, pts.slice(2, 7).map(([x, y]) => [x * 0.6 - w * 0.06, y * 0.75])); gg.fillStyle = ink('#8f9a4c'); D.ell(gg, -w * 0.1, w * 0.42, w * 0.2, w * 0.07); }, { w: w * 1.1, h: w * 0.6, name: 'rock' }); };
  const fence = () => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(C.wood); D.rect(gg, -2.4, 0.55, 4.8, 0.22, 0.05); D.rect(gg, -2.4, 1.25, 4.8, 0.22, 0.05); gg.fillStyle = ink(P2.shade(C.wood, 0.1)); for (let i = 0; i < 6; i++) { const x = -2.3 + i * 0.92; D.poly(gg, [[x - 0.13, 0], [x + 0.13, 0], [x + 0.13, 1.6], [x, 1.8], [x - 0.13, 1.6]]); } }, { w: 5, h: 1.9, name: 'fence' });
  const KINDS = { tree, bush, flowers, tuft, rock, fence };

  // ---- cottages: box folds with shingle roofs, a door, windows that glow, a chimney with smoke -------------------
  const paintWall = (wall, trim, door) => (P) => {
    const { box } = P, cx = (box.x0 + box.x1) / 2;
    P.gradient(P2.shade(wall, 0.05), P2.shade(wall, -0.07), 0.3); P.felt(0.2);
    P.marks('brick', { color: P2.shade(wall, -0.2), alpha: 0.25, size: 0.1 });
    P.layer((g) => g.fillRect(box.x0 - 0.1, box.y0 - 0.1, box.w + 0.2, 0.5), P2.shade(C.stone, 0.05), { depth: 1 });
    const win = door ? [[cx - box.w * 0.3, box.y0 + box.h * 0.58], [cx + box.w * 0.3, box.y0 + box.h * 0.58]] : [[cx, box.y0 + box.h * 0.55]];
    if (door) { P.layer((g) => { g.beginPath(); g.moveTo(cx - 0.5, box.y0); g.lineTo(cx - 0.5, box.y0 + 1.4); g.arc(cx, box.y0 + 1.4, 0.5, Math.PI, 0, true); g.lineTo(cx + 0.5, box.y0); g.closePath(); g.fill(); }, C.door, { depth: 1.1 });
      P.draw((g) => { g.fillStyle = C.butter; g.beginPath(); g.arc(cx + 0.28, box.y0 + 0.9, 0.07, 0, 7); g.fill(); }); }
    P.layer((g) => { for (const [x, y] of win) g.fillRect(x - 0.42, y - 0.42, 0.84, 0.84); }, trim, { depth: 1 });
    P.layer((g) => { for (const [x, y] of win) { g.fillRect(x - 0.32, y - 0.32, 0.29, 0.29); g.fillRect(x + 0.03, y - 0.32, 0.29, 0.29); g.fillRect(x - 0.32, y + 0.03, 0.29, 0.29); g.fillRect(x + 0.03, y + 0.03, 0.29, 0.29); } }, C.glass, { depth: 0.6, lip: 0.5 });
    P.glow((g) => { for (const [x, y] of win) g.fillRect(x - 0.32, y - 0.32, 0.64, 0.64); });
    P.layer((g) => { for (const [x, y] of win) g.fillRect(x - 0.5, y - 0.56, 1.0, 0.14); }, P2.shade(trim, -0.15), { depth: 0.9 });
    P.innerShade(P2.shade(wall, -0.5), { alpha: 0.3, blurPx: 10 });
  };
  const paintRoof = (roof) => (P) => {
    const { box } = P, rowH = 0.6, tones = [P2.shade(roof, 0.08), P2.shade(roof, -0.06), P2.shade(roof, 0.15)];
    P.fill(P2.shade(roof, -0.2)); let k = 0;
    for (let y = box.y0 + 0.05; y < box.y1; y += rowH, k++) { const off = (k % 2) * 0.3;
      P.layer((g) => { g.fillRect(box.x0 - 1, y, box.w + 2, rowH + 0.02); for (let x = box.x0 - 0.6 + off; x < box.x1 + 0.6; x += 0.6) g.fillRect(x - 0.27, y - 0.22, 0.54, 0.24); }, tones[k % 3], { depth: 0.8, shadow: 1.1 }); }
    P.innerShade(P2.shade(roof, -0.55), { alpha: 0.3, blurPx: 10 });
  };
  const vents = [];
  const cottage = (x, z, { w = 4.6, d = 3.6, wallH = 3.2, roofH = 2.4, roof = C.roofA, wall = C.wall, trim = '#5f7f6a', yaw = 0, seed: s = 71 } = {}) => {
    const node = boxFold({ w, d, wallH, roofH, paper: H.paper, seed: s, print: H.cardOpts(x, z), paints: { front: paintWall(wall, trim, true), gable: paintWall(P2.shade(wall, -0.04), trim, false), roof: paintRoof(roof) } });
    const [cp, cpaint] = P2.drawnPiece((g, ink) => { g.fillStyle = ink('#a0614a'); D.rect(g, -0.28, 0, 0.56, 1.1, 0.04); g.fillStyle = ink('#7a4636'); D.rect(g, -0.34, 1.0, 0.68, 0.18, 0.03); }, { w: 0.8, h: 1.3, name: 'chimney' });
    const ch = makeCard(cp, { paint: cpaint, paper: H.paper, seed: s + 400, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: 48 });
    ch.position.set(w * 0.26, -0.2, 0.02); node.userData.ridge.add(ch);
    const h = popup(null, null, { node, height: wallH + roofH, x, z, yaw, solid: 2.6 });
    H.glowing(h.group); vents.push({ object: ch, offset: [0, 1.2, 0] }); mark(x, z, Math.max(w, d) * 0.75);
    return h;
  };
  const spots = {};
  // two cottages flank the path beyond the stage
  for (const [s, off, o] of [[44, 7.5, { roof: C.roofA, yaw: -0.35, seed: 71 }], [64, -7.5, { roof: C.roofB, wall: C.wallB, yaw: 0.3, seed: 79 }]]) {
    const p = pathAt(s), x = p.x - p.tz * off, z = p.z + p.tx * off;
    if (seen(x, z, 0.2, 2)) spots[`cottage${Object.keys(spots).length + 1}`] = [x, z], cottage(x, z, o);
  }
  // a fence along the path near the stage, a bench-rock group
  { const p = pathAt(30), x = p.x - p.tz * 3.6, z = p.z + p.tx * 3.6; if (free(x, z, -2)) { popup(...fence(), { x, z, yaw: Math.atan2(p.tx, p.tz) - Math.PI / 2 + 0.2 }); mark(x, z, 2.6); } }

  // ---- fill: groups of different pieces where the film looks; trees away from the path ------------------------------
  const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
  const lush = (x, z) => 0.5 + 0.25 * Math.sin(x * 0.13 + 1.1) * Math.cos(z * 0.17 - 0.4) + 0.2 * Math.sin(x * 0.05 - z * 0.07);
  const place = (kind, x, z, o = {}) => {
    const [pts, paint] = KINDS[kind]();
    const cross = kind === 'tree' ? true : kind === 'rock' ? 'half' : false;
    return popup(pts, paint, { x, z, cross, sway: kind === 'tree' ? 0.3 : kind === 'tuft' || kind === 'flowers' ? 0.8 : kind === 'bush' ? 0.4 : 0, yaw: o.yaw ?? (rnd() - 0.5) * 0.5, scale: o.scale ?? 1 });
  };
  for (let gx = -66; gx <= 66; gx += 3.0) for (let gz = -60; gz <= 36; gz += 3.0) {
    rnd = P2.rng(cellSeed(gx, gz, 19));
    const x = gx + (rnd() - 0.5) * 2.4, z = gz + (rnd() - 0.5) * 2.4;
    if (!seen(x, z, 0.12, 1.5) || !free(x, z)) continue;
    const L = lush(x, z), pd = pathDist(x, z);
    if (L > 0.6 && pd > 6) { place('tree', x, z); mark(x, z, 2.2); continue; }
    if (rnd() < 0.12) continue;
    const kinds = pd < 5 ? ['flowers', 'tuft', 'rock', 'bush'] : ['bush', 'flowers', 'tuft', 'rock', 'bush'];
    const n = 3 + Math.floor(rnd() * 4);
    for (let i = 0; i < n; i++) { const a = rnd() * 6.28, r = 0.6 + rnd() * 1.3, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (free(px, pz, -0.5)) place(kinds[(i + Math.floor(rnd() * 5)) % kinds.length], px, pz); }
    mark(x, z, 1.6);
  }
  // far hills: stepped sails, lighter toward the front
  rnd = P2.rng(seed + 5);
  for (const [x, z, w, h, col] of [[-32, -48, 28, 7, '#8fa86a'], [0, -52, 32, 8, '#7f9a62'], [34, -48, 28, 7, '#94a872'], [-58, -36, 22, 6, '#869e66'], [58, -36, 22, 6, '#8fa86a']]) {
    if (!seen(x, z, 0.3, 4)) continue;
    const layers = [0, 1, 2].map((k) => { const c = P2.shade(col, -0.08 + k * 0.1); return { pts: P2.roughen(P2.shape.hill(rnd, { w: w * (1 - k * 0.12), h: h * (1 - k * 0.18), bumps: 3 }), rnd), d: k * 1.1, dx: (k - 1) * 1.2,
      paint: (P) => { const { box } = P; P.gradient(P2.shade(c, 0.08), P2.shade(c, -0.08), 0); P.felt(0.4); P.layer((g) => { for (let i = 0; i < 12; i++) D.ell(g, box.x0 + box.w * (i + 0.5) / 12, box.y1 * 0.7, box.w / 22, box.h * 0.12); }, P2.shade(c, 0.12), { depth: 0.9 }); P.marks('dot', { color: '#f4efe2', alpha: 0.4, size: 0.06, density: 0.3 }); } }; });
    H.stack(x, z, layers, { yaw: 0 });
  }
  // big blurred pieces along the bottom edge of the opening frame (the miniature read)
  for (const [sx, k] of [[-0.75, 'bush'], [-0.1, 'flowers'], [0.55, 'bush'], [0.9, 'tuft']]) { const p = H.groundAt(sx, -1.05); if (p && free(p.x, p.z + 3, -1.5)) place(k, p.x, p.z + 3, { scale: 1.5 }); }

  // ---- life: butterflies over the flowers, chimney smoke, cloud shadows, a few birds ----------------------------------
  const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: seed + 11, wind: [0.9, 0.35], box: { w: 18, d: 16, h: 4 } });
  life.flyers({ count: 10, colors: ['#f0c75a', '#f4efe2', '#e88a8a'], size: 0.22, roam: 1.6, height: [0.4, 1.1] });
  life.puffs({ at: vents, perEmitter: 3, life: 4, rise: 0.5, size: [0.2, 0.4], drift: 0.3 });
  life.cloudShadows({ count: 5, size: [3, 5], alpha: 0.1, speed: 0.35, color: '#5a5a30' });
  life.flock({ size: 4, every: 9, cross: 12, height: 2.8 });
  life.reset(H.target);
  H.onStep((t, dt) => life.update(dt, H.target));
  H.onRestart(() => life.reset(H.target));
  return { path: PP, pathAt, spots, life };
}
