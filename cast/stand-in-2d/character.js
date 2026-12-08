// STAND-IN 2D: the blocking mannequin as a FLAT CUT-OUT PUPPET (Lotte Reiniger / Paper Mario lineage): die-cut paper
// parts jointed in one plane, drawn in three-quarter view facing screen-right, layered a little apart (back arm, back
// leg, body, front leg, head, front arm) so they overlap with soft shadows between them. The puppet turns to face the
// camera and flips to face the way it walks (studio/director/cast.js does both: rig.kind = '2d').
//
// Joints (all rotate in the picture plane; + swings toward the way it faces): hips (bodyY, the hop), body (pivot at
// the hips: - leans forward), head (neck: + tips back / looks up), armF / armB (shoulders), legF / legB (hips).
// Faces (replacement cards, the whole head drawn each time): neutral, happy, sad, surprised, blink.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';

const D = P2.draw2;
export const meta = { name: 'stand-in-2d', height: 3.6, kind: '2d', faces: ['neutral', 'happy', 'sad', 'surprised', 'blink'] };

// poses in the picture plane (degrees about the view axis; + = toward the way the puppet faces / up in front)
export const POSES_2D = {
  rest: {},
  // the front arm never crosses the face: raised arms stay below ~125 deg (hand just ahead of the face), or use armB
  wave: { armF: { z: 122 }, head: { z: 7 }, body: { z: 3 } },
  waveB: { armF: { z: 98 }, head: { z: 7 }, body: { z: 3 } },
  waveL: { armB: { z: 158 }, head: { z: 6 } },
  waveLB: { armB: { z: 130 }, head: { z: 6 } },
  cheer: { armF: { z: 125 }, armB: { z: 165 }, head: { z: 10 }, bodyY: 0.14 },
  jump: { armF: { z: 120 }, armB: { z: 150 }, legF: { z: 28 }, legB: { z: -16 }, bodyY: 0.9 },
  crouch: { body: { z: -16 }, head: { z: 10 }, armF: { z: 30 }, armB: { z: 22 } },
  slump: { body: { z: -9 }, head: { z: -22 }, armF: { z: 4 }, armB: { z: 2 } },
  shrug: { armF: { z: 42 }, armB: { z: 38 }, head: { z: 9 }, bodyY: 0.05 },
  think: { armF: { z: 128 }, head: { z: 12 } },
  point: { armF: { z: 90 }, head: { z: 4 } },
  lookUp: { head: { z: 22 }, body: { z: 4 } },
  lookDown: { head: { z: -20 } },
  lookLeft: { lookBack: 1, head: { z: 4 } },      // looks behind: the head card turns round
  lookRight: { head: { z: 12 }, body: { z: 3 } },  // looks ahead and up
  lookBack: { lookBack: 1, head: { z: 4 } },
  shy: { head: { z: -16 }, armF: { z: 22 }, armB: { z: 18 }, body: { z: -4 } },
  hug: { armF: { z: 72 }, armB: { z: 70 } },
  reach: { armF: { z: 118 }, armB: { z: 160 }, head: { z: 18 } },
  startled: { armF: { z: 62 }, armB: { z: 52 }, body: { z: 8 }, head: { z: 12 }, bodyY: 0.14 },
  bow: { body: { z: -30 }, head: { z: -12 } },
};

export function build(H, { scale = 1.3, colors = {} } = {}) {
  const THREE = H.THREE;
  const C = { body: '#8a9aa8', trim: '#e8dcc4', skin: '#efe0c6', legs: '#6b6f80', feet: '#4a4035', ink: '#2b2420', cheek: '#e0a08a', ...colors };
  const back = (c) => P2.shade(c, -0.14);                       // far limbs a step darker: depth in a flat puppet
  const g = new THREE.Group(); g.name = 'stand-in-2d';
  const flip = new THREE.Group(); g.add(flip);                  // scale.x = +-1: faces screen-right / left
  const hips = new THREE.Group(); flip.add(hips);
  const T = 0.04;
  const card = ([pts, paint], seed, parent, { x = 0, y = 0, z = 0, name = '', backPrint = 'mirror' } = {}) => {
    const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.035, pxPerUnit: 80, seed, back: backPrint, folds: [] });
    m.position.set(x, y, z); m.name = name; parent.add(m); return m;
  };
  const arc = (gg, cx, cy, r, a0, a1, w) => { const n = 14, pts = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + Math.cos(a) * (r + w / 2), cy + Math.sin(a) * (r + w / 2)]); } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + Math.cos(a) * (r - w / 2), cy + Math.sin(a) * (r - w / 2)]); } D.poly(gg, pts); };
  // layers (z, toward the camera): back arm, back leg, body, front leg, head, front arm
  const Z = { armB: -0.15, legB: -0.09, body: 0, legF: 0.06, head: 0.11, armF: 0.17 };
  const HIP = 0.95;
  // ---- legs: a trouser leg and a shoe pointing forward (+x) --------------------------------------------------------
  const legArt = (col, name) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(col); D.rect(gg, -0.11, 0.16, 0.22, 0.84, 0.08);
    gg.fillStyle = ink(C.feet); D.ell(gg, 0.06, 0.1, 0.2, 0.1); D.rect(gg, -0.12, 0, 0.3, 0.14, 0.05);
    gg.fillStyle = ink(P2.shade(col, -0.18), 'print'); D.rect(gg, -0.11, 0.2, 0.22, 0.04);
  }, { w: 0.5, h: 1.05, name });
  const legOn = (key, x, col) => { const p = new THREE.Group(); p.position.set(x, HIP, Z[key]); hips.add(p); card(legArt(col, key), key === 'legF' ? 501 : 502, p, { y: -0.97, name: key }); return p; };
  const legB = legOn('legB', -0.1, back(C.legs)), legF = legOn('legF', 0.1, C.legs);
  // ---- the body: a soft pear in three-quarter view (front edge rounder), collar, buttons toward the front ----------
  const body = new THREE.Group(); body.position.set(0, HIP, 0); hips.add(body);
  const torso = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.body); D.rect(gg, -0.36, 0, 0.74, 1.24, 0.3); D.ell(gg, 0.06, 0.32, 0.4, 0.34);
    gg.fillStyle = ink(P2.shade(C.body, -0.12)); D.rect(gg, -0.36, 0.05, 0.16, 1.1, 0.08);          // the far side, in shade
    gg.fillStyle = ink(C.trim); D.ell(gg, 0.06, 1.16, 0.3, 0.1);                                    // collar
    gg.fillStyle = ink(P2.shade(C.body, -0.22), 'print'); D.rect(gg, -0.36, 0.42, 0.8, 0.05);        // belt seam
    gg.fillStyle = ink(C.trim, 'print'); for (const y of [0.62, 0.8, 0.98]) D.ell(gg, 0.2, y, 0.04, 0.04);
  }, { w: 0.95, h: 1.32, name: 'body' });
  card(torso, 503, body, { y: 0.78 - HIP, z: Z.body, name: 'body', backPrint: (P) => { P.gradient(P2.shade(C.body, -0.02), P2.shade(C.body, -0.14), 0.5); P.felt(0.3); } });
  // ---- the head: replacement cards, the whole head drawn per expression, features toward the front --------------
  const head = new THREE.Group(); head.position.set(0.04, 1.98 - HIP, Z.head); body.add(head);
  const faceArt = (kind) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.skin); D.ell(gg, 0, 0.42, 0.42, 0.42); D.ell(gg, -0.36, 0.4, 0.09, 0.12);  // head, ear at the back
    gg.fillStyle = ink(P2.shade(C.skin, -0.1), 'print'); D.ell(gg, -0.36, 0.4, 0.04, 0.06);
    gg.fillStyle = ink(C.cheek, 'print'); D.ell(gg, 0.27, 0.28, 0.07, 0.045);
    gg.fillStyle = ink(C.ink, 'print');
    const e1 = 0.04, e2 = 0.26, ey = 0.46;                                                          // eyes toward the front
    if (kind === 'happy') { arc(gg, e1, ey - 0.03, 0.055, 0.3, Math.PI - 0.3, 0.035); arc(gg, e2, ey - 0.03, 0.05, 0.3, Math.PI - 0.3, 0.035); arc(gg, 0.18, 0.3, 0.11, Math.PI + 0.4, 2 * Math.PI - 0.3, 0.035); }
    else if (kind === 'sad') { D.ell(gg, e1, ey - 0.02, 0.04, 0.05); D.ell(gg, e2, ey - 0.02, 0.035, 0.05); D.poly(gg, [[e1 - 0.07, ey + 0.08], [e1 + 0.07, ey + 0.13], [e1 + 0.07, ey + 0.16], [e1 - 0.07, ey + 0.11]]); D.poly(gg, [[e2 - 0.06, ey + 0.13], [e2 + 0.07, ey + 0.08], [e2 + 0.07, ey + 0.11], [e2 - 0.06, ey + 0.16]]); arc(gg, 0.17, 0.16, 0.09, 0.5, Math.PI - 0.5, 0.032); }
    else if (kind === 'surprised') { D.ell(gg, e1, ey, 0.06, 0.075); D.ell(gg, e2, ey, 0.055, 0.075); D.ell(gg, 0.18, 0.24, 0.055, 0.07); gg.fillStyle = ink(C.skin, 'print'); D.ell(gg, 0.18, 0.24, 0.028, 0.04); }
    else if (kind === 'blink') { arc(gg, e1, ey + 0.04, 0.05, Math.PI + 0.3, 2 * Math.PI - 0.3, 0.03); arc(gg, e2, ey + 0.04, 0.045, Math.PI + 0.3, 2 * Math.PI - 0.3, 0.03); D.rect(gg, 0.12, 0.25, 0.13, 0.03, 0.015); }
    else { D.ell(gg, e1, ey, 0.04, 0.055); D.ell(gg, e2, ey, 0.035, 0.055); D.rect(gg, 0.12, 0.25, 0.13, 0.03, 0.015); }
  }, { w: 1.0, h: 0.9, name: `face ${kind}` });
  const faces = {};
  meta.faces.forEach((k, i) => { faces[k] = card(faceArt(k), 510 + i, head, { y: -0.08, name: `face ${k}` }); faces[k].visible = k === 'neutral'; });
  // ---- arms: a sleeve and a hand, hung from shoulders inside the body's outline (layers keep them apart) ----------
  const armArt = (col, name) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(col); D.rect(gg, -0.1, 0.13, 0.2, 0.7, 0.1);
    gg.fillStyle = ink(C.trim); D.rect(gg, -0.1, 0.12, 0.2, 0.08, 0.04);
    gg.fillStyle = ink(C.skin); D.ell(gg, 0, 0.08, 0.1, 0.09);
  }, { w: 0.3, h: 0.88, name });
  const armOn = (key, x, col) => { const p = new THREE.Group(); p.position.set(x, 1.9 - HIP, Z[key]); body.add(p); card(armArt(col, key), key === 'armF' ? 520 : 521, p, { y: -0.8, name: key }); return p; };
  const armB = armOn('armB', -0.12, back(C.body)), armF = armOn('armF', 0.12, P2.shade(C.body, 0.06));
  g.scale.setScalar(scale);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return {
    name: meta.name, kind: '2d', group: g, flip, faces, side: 1,
    joints: { hips, body, head, armF, armB, legF, legB },
    poses: POSES_2D,
    legLen: 0.97 * scale, stepLen: 0.42 * meta.height, height: meta.height, walkSpeed: 1.9 * meta.height,
    aimY: 2.0 * scale,
  };
}
