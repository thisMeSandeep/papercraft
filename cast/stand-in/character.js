// STAND-IN: the blocking mannequin. A plain paper doll with every joint and face the rig contract names
// (cast/README.md), used to block shots and timing before a story's real characters exist, and as the worked example
// of how a character is built. Construction after mechanisms.md section 12: every part a frontal card with a profile
// card behind it (a T), limbs on pivots beside the body, layers so no card cuts another in any pose.
//
// Joints: hips (carries everything; bodyY and the walk's hop move it), legL / legR (hip pivots), body (the torso,
// pivot at the hips: leans, rolls, turns), head (neck pivot), armL / armR (shoulder pivots). Faces (replacement
// cards): neutral, happy, sad, surprised, blink.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';

const D = P2.draw2;
export const meta = { name: 'stand-in', height: 3.6, faces: ['neutral', 'happy', 'sad', 'surprised', 'blink'] };

export function build(H, { scale = 1.35, colors = {} } = {}) {
  const THREE = H.THREE;
  const C = { body: '#8a9aa8', bodySide: '#7a8a98', trim: '#e8dcc4', skin: '#efe0c6', skinSide: '#e4d2b4', legs: '#6b6f80', feet: '#4a4035', ink: '#2b2420', cheek: '#e0a08a', ...colors };
  const g = new THREE.Group(); g.name = 'stand-in';
  const hips = new THREE.Group(); g.add(hips);
  const PROFILE = -Math.PI / 2, T = 0.05, GAP = 0.03, SIDE = 0.01;
  const card = ([pts, paint], seed, parent, { x = 0, y = 0, z = 0, ry = 0, back = 'mirror', name = '', cut = null } = {}) => {
    const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.04, pxPerUnit: 72, seed, back, folds: [], geomPts: cut });
    m.position.set(x, y, z); m.rotation.y = ry; m.name = name; parent.add(m); return m;
  };
  const ext = ([pts]) => pts.reduce((e, [x, y]) => ({ x0: Math.min(e.x0, x), x1: Math.max(e.x1, x), y0: Math.min(e.y0, y), y1: Math.max(e.y1, y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  const behind = (piece, z0) => z0 - T / 2 - GAP - ext(piece).x1;
  const band = (pts, lo, hi, k = 1) => [[lo, 1], [hi, -1]].reduce((poly, [v, s]) => {
    const out = [], ok = (p) => s * (p[k] - v) >= 0;
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (ok(a)) out.push(a); if (ok(a) !== ok(b)) { const t = (v - a[k]) / (b[k] - a[k]); out.push(k ? [a[0] + (b[0] - a[0]) * t, v] : [v, a[1] + (b[1] - a[1]) * t]); } });
    return out;
  }, pts);
  const plain = (c) => (P) => { P.gradient(P2.shade(c, 0.08), P2.shade(c, -0.1), 0.5); P.felt(0.3); };
  // a filled arc (mouths, closed eyes, brows): drawn as a thin crescent so the cut and the print agree
  const arc = (gg, cx, cy, r, a0, a1, w) => { const n = 14, pts = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + Math.cos(a) * (r + w / 2), cy + Math.sin(a) * (r + w / 2)]); } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + Math.cos(a) * (r - w / 2), cy + Math.sin(a) * (r - w / 2)]); } D.poly(gg, pts); };

  const HIP = 0.95, Z = { face: 0.2, body: 0, legs: -0.22 };   // the face a layer well in front: it can turn ~30 deg before its edge reaches the torso
  // ---- legs (a layer behind the torso; apart, so they scissor and never overlap) -------------------------------
  const legFront = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(C.legs); D.rect(gg, -0.1, 0.18, 0.2, 0.8, 0.06); gg.fillStyle = ink(C.feet); D.rect(gg, -0.12, 0, 0.24, 0.22, 0.08); }, { w: 0.3, h: 1.0, name: `leg ${i}` });
  const legSide = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(P2.shade(C.legs, -0.08)); D.rect(gg, -0.1, 0.18, 0.2, 0.8, 0.06); gg.fillStyle = ink(C.feet); D.rect(gg, -0.1, 0, 0.3, 0.22, 0.09); }, { w: 0.45, h: 1.0, name: `leg ${i} side` });
  const hipX = ext(legFront(0)).x1 + T / 2 + SIDE;
  const [legR, legL] = [-hipX, hipX].map((x, i) => {   // the character's right is -x (it faces +z)
    const hip = new THREE.Group(); hip.position.set(x, HIP, Z.legs); hips.add(hip);
    const side = legSide(i);
    card(legFront(i), 410 + i, hip, { y: -0.97, name: `leg ${i}` });
    card(side, 420 + i, hip, { y: -0.97, z: behind(side, 0), ry: PROFILE, back: 'through', name: `leg ${i} side` });
    return hip;
  });
  // ---- the body (torso) on a pivot at the hips --------------------------------------------------------------------
  const body = new THREE.Group(); body.position.set(0, HIP, 0); hips.add(body);
  const torso = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.body); D.rect(gg, -0.38, 0, 0.76, 1.28, 0.24);
    gg.fillStyle = ink(C.trim); D.rect(gg, -0.3, 1.1, 0.6, 0.12, 0.06);                     // collar band
    gg.fillStyle = ink(P2.shade(C.body, -0.2), 'print'); D.rect(gg, -0.38, 0.5, 0.76, 0.05);  // a belt seam
    gg.fillStyle = ink(C.trim, 'print'); for (const y of [0.78, 0.95]) D.ell(gg, 0, y, 0.04, 0.04);
  }, { w: 0.85, h: 1.3, name: 'torso' });
  const TORSO_Y = 0.78 - HIP, tx = ext(torso), torsoTop = 0.78 + tx.y1;
  card(torso, 401, body, { y: TORSO_Y, z: Z.body, back: plain(P2.shade(C.body, -0.06)), name: 'torso' });
  const torsoSide = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(C.bodySide); D.rect(gg, -0.22, 0, 0.44, 1.24, 0.18); gg.fillStyle = ink(P2.shade(C.bodySide, -0.2), 'print'); D.rect(gg, -0.22, 0.5, 0.44, 0.05); }, { w: 0.5, h: 1.3, name: 'torso side' });
  const DEPTH = 0.3, torsoSideZ = behind(torsoSide, Z.body), torsoBack = Z.body - T / 2 - GAP - DEPTH;
  card(torsoSide, 402, body, { y: 0.8 - HIP, z: torsoSideZ, ry: PROFILE, back: 'through', name: 'torso side', cut: band(torsoSide[0], torsoBack - torsoSideZ, 9, 0) });
  // ---- the head on a neck pivot: replacement face cards in front, a profile card a plane aside behind ----------
  const NECK = torsoTop - 0.06;
  const head = new THREE.Group(); head.position.set(0, NECK - HIP, 0); body.add(head);
  const FACE_Y = 1.86 - NECK;
  const faceArt = (kind) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.skin); D.ell(gg, 0, 0.4, 0.38, 0.4);
    gg.fillStyle = ink(C.cheek, 'print'); D.ell(gg, -0.22, 0.27, 0.06, 0.04); D.ell(gg, 0.22, 0.27, 0.06, 0.04);
    gg.fillStyle = ink(C.ink, 'print');
    const ex = 0.13, ey = 0.42;
    if (kind === 'happy') { for (const s of [-1, 1]) arc(gg, s * ex, ey - 0.03, 0.06, 0.25, Math.PI - 0.25, 0.035); arc(gg, 0, 0.26, 0.11, Math.PI + 0.35, 2 * Math.PI - 0.35, 0.035); }
    else if (kind === 'sad') { for (const s of [-1, 1]) { D.ell(gg, s * ex, ey - 0.02, 0.04, 0.05); D.poly(gg, [[s * 0.07, ey + 0.11], [s * 0.2, ey + 0.06], [s * 0.2, ey + 0.09], [s * 0.07, ey + 0.14]]); } arc(gg, 0, 0.13, 0.1, 0.45, Math.PI - 0.45, 0.032); }
    else if (kind === 'surprised') { for (const s of [-1, 1]) D.ell(gg, s * ex, ey, 0.06, 0.075); D.ell(gg, 0, 0.21, 0.06, 0.075); gg.fillStyle = ink(C.skin, 'print'); D.ell(gg, 0, 0.21, 0.03, 0.045); }
    else if (kind === 'blink') { for (const s of [-1, 1]) arc(gg, s * ex, ey + 0.04, 0.06, Math.PI + 0.3, 2 * Math.PI - 0.3, 0.03); D.rect(gg, -0.07, 0.22, 0.14, 0.03, 0.015); }
    else { for (const s of [-1, 1]) D.ell(gg, s * ex, ey, 0.04, 0.055); D.rect(gg, -0.07, 0.22, 0.14, 0.03, 0.015); }
  }, { w: 0.85, h: 0.85, name: `face ${kind}` });
  const faces = {};
  meta.faces.forEach((k, i) => { faces[k] = card(faceArt(k), 430 + i, head, { y: FACE_Y, z: Z.face, back: plain(P2.shade(C.skin, -0.12)), name: `face ${k}` }); faces[k].visible = k === 'neutral'; });
  const headSide = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(C.skinSide); D.ell(gg, 0, 0.4, 0.34, 0.38); gg.fillStyle = ink(C.ink, 'print'); D.ell(gg, 0.22, 0.42, 0.03, 0.045); }, { w: 0.75, h: 0.85, name: 'head side' });
  const headTop = FACE_Y + 0.8 - 0.04;
  card(headSide, 405, head, { x: T * 1.3, y: FACE_Y, z: behind(headSide, Z.face), ry: PROFILE, back: 'through', name: 'head side', cut: band(headSide[0], (torsoTop + GAP) - NECK - FACE_Y + 0.06, headTop - FACE_Y) });
  // ---- arms on shoulder pivots right beside the torso ------------------------------------------------------------
  const armArt = (c, name) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(c); D.rect(gg, -0.1, 0.14, 0.2, 0.66, 0.09); gg.fillStyle = ink(C.trim); D.rect(gg, -0.1, 0.12, 0.2, 0.08, 0.04); gg.fillStyle = ink(C.skin); D.ell(gg, 0, 0.08, 0.09, 0.08); }, { w: 0.3, h: 0.85, name });
  const shoulderX = tx.x1 + ext(armArt(C.body, 'arm')).x1 + SIDE, SHOULDER = torsoTop - 0.1;
  const [armR, armL] = [-shoulderX, shoulderX].map((x, i) => {
    const sh = new THREE.Group(); sh.position.set(x, SHOULDER - HIP, Z.body); body.add(sh);
    const side = armArt(C.bodySide, `arm ${i} side`);
    card(armArt(C.body, `arm ${i}`), 440 + i, sh, { y: -0.8, name: `arm ${i}` });
    card(side, 450 + i, sh, { y: -0.8, z: behind(side, 0), ry: PROFILE, back: 'through', name: `arm ${i} side` });
    return sh;
  });
  g.scale.setScalar(scale);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return {
    name: meta.name, group: g, faces,
    joints: { hips, body, head, armL, armR, legL, legR },
    legLen: 0.97 * scale, stepLen: 0.45 * meta.height, height: meta.height, walkSpeed: 1.9 * meta.height,   // walk: ~1.9 heights a second at full stride
    aimY: 2.0 * scale,
    poses: {},   // the character's own poses go here (merged over studio/director/cast.js POSES)
  };
}
