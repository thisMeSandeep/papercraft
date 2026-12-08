// Acting: BLOCKING (where an actor is, which way it faces) and PERFORMANCE (poses, faces, the walk, breathing, blinks)
// as pure functions of film time, so every capture replays the same film frame for frame.
//
//   const pipWalk = blocking([
//     { t: 0.0, at: [8, 2], face: -30 },          // stands at (x 8, z 2), turned 30 deg to its right
//     { t: 1.0, at: [8, 2] },                     // holds until 1.0 s
//     { t: 3.2, at: [2, -1] },                    // walks there, arriving at 3.2 s (eased start and stop)
//     { t: 3.2, face: 10 },                       // then turns to face 10 deg
//   ]);
//   const pip = perform(standIn(H), {
//     blocking: pipWalk,
//     acting: [[3.4, 'wave', 0.35, 'pop'], [4.6, 'rest', 0.5]],   // [t, pose, transition seconds, ease]
//     faces:  [[0, 'neutral'], [3.3, 'happy']],                   // replacement faces, swapped on the frame
//   });
//   directFilm(H, { shots, actors: [pip] });
//
// Headings are degrees about the vertical: 0 faces +z (toward a camera at azim 0), 90 faces +x. To face the camera,
// face = the shot's azim. Joints are rotated in degrees: x pitches forward (+) / back, y turns left (+) / right,
// z rolls; for an arm, z raises it out to the side (+ for the arm on the character's left, armL; - for armR), x swings
// a limb forward (+) or back, x tips the body or head forward (+, a nod), y turns it to the character's left (+).
import * as THREE from 'three';
import { cardClips } from 'papercraft/lib/paperkit-3d.js';

const D2R = Math.PI / 180;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const angDiff = (a, b) => { let d = (b - a) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };

export const EASE = {
  linear: (u) => u,
  inOut: (u) => u * u * (3 - 2 * u),
  out: (u) => 1 - (1 - u) * (1 - u),
  in: (u) => u * u,
  // paper pops: a fast move that overshoots ~10 % and settles (law 10: rise fast with 8-15 % overshoot)
  pop: (u) => { const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); },
  // a slump: slow start, heavy landing
  sag: (u) => 1 - Math.cos(u * Math.PI / 2) * (1 - u * 0.15),
};

/**
 * Blocking: keys { t, at?: [x, z], face?: deg, y?: height }. Between two keys at different places the actor walks
 * (eased start and stop), arriving on time; at the same place it stands. Walking, it faces the way it goes; standing,
 * it turns to the last `face` given. Turns are smoothed (turnRate /s, exponential). Precomputed at `rate` Hz. A shot
 * may follow it (`at: thisBlocking`): the camera aims at aimY above its feet (the chest of a 3.6-tall character).
 */
export function blocking(keys, { rate = 120, turnRate = 6, tail = 2, aimY = 2.6 } = {}) {
  const K = [...keys].sort((a, b) => a.t - b.t);
  const pos = []; let last = null;
  for (const k of K) { if (k.at) last = k.at; pos.push({ t: k.t, at: k.at || last, face: k.face, y: k.y }); }
  if (!pos[0].at) throw new Error('blocking: the first key needs `at`');
  const end = K[K.length - 1].t + tail, n = Math.ceil(end * rate) + 1;
  const X = new Float32Array(n), Z = new Float32Array(n), Y = new Float32Array(n), HD = new Float32Array(n), W = new Float32Array(n), S = new Float32Array(n);
  const smooth = (u) => u * u * (3 - 2 * u);
  let faceGoal = pos[0].face ?? 0, heading = faceGoal, walked = 0, px = pos[0].at[0], pz = pos[0].at[1];
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    let j = 0; while (j < pos.length - 1 && pos[j + 1].t <= t) j++;
    const a = pos[j], b = pos[Math.min(j + 1, pos.length - 1)];
    const moving = b !== a && (a.at[0] !== b.at[0] || a.at[1] !== b.at[1]) && b.t > a.t;
    const u = moving ? smooth(clamp01((t - a.t) / (b.t - a.t))) : 0;
    const x = moving ? a.at[0] + (b.at[0] - a.at[0]) * u : a.at[0], z = moving ? a.at[1] + (b.at[1] - a.at[1]) * u : a.at[1];
    for (let q = 0; q <= j; q++) if (pos[q].face !== undefined) faceGoal = pos[q].face;
    const goal = moving ? Math.atan2(b.at[0] - a.at[0], b.at[1] - a.at[1]) / D2R : faceGoal;
    heading = i === 0 ? goal : heading + angDiff(heading, goal) * (1 - Math.exp(-turnRate / rate));
    const step = Math.hypot(x - px, z - pz); walked += step;
    X[i] = x; Z[i] = z; Y[i] = a.y ?? 0; HD[i] = heading; W[i] = walked; S[i] = step * rate;
    px = x; pz = z;
  }
  const sample = (arr, t) => { const f = Math.max(0, Math.min(n - 1.001, t * rate)), i = Math.floor(f), k = f - i; return arr[i] + (arr[i + 1] - arr[i]) * k; };
  return {
    at: (t) => [sample(X, t), sample(Y, t), sample(Z, t)],
    heading: (t) => sample(HD, t),
    walked: (t) => sample(W, t),
    speed: (t) => sample(S, t),
    duration: end, aimY,   // a shot can follow the blocking itself: { from: { at: walkBlocking, ... } }
  };
}

/** Poses every character understands (joint names of the rig contract: cast/README.md). Degrees; bodyY in units. */
export const POSES = {
  rest: {},
  wave: { armR: { z: -150, x: 10 }, head: { z: -6 }, body: { z: 2 } },
  waveB: { armR: { z: -128, x: 10 }, head: { z: -6 }, body: { z: 2 } },              // alternate with wave: the hand waves
  waveL: { armL: { z: 150, x: 10 }, head: { z: 6 }, body: { z: -2 } },
  waveLB: { armL: { z: 128, x: 10 }, head: { z: 6 }, body: { z: -2 } },
  cheer: { armL: { z: 150 }, armR: { z: -150 }, head: { x: -12 }, bodyY: 0.12 },
  jump: { armL: { z: 120 }, armR: { z: -120 }, legL: { x: -10 }, legR: { x: 10 }, bodyY: 0.9 },
  crouch: { body: { x: 18 }, head: { x: -12 }, armL: { x: 30 }, armR: { x: 30 } },
  slump: { body: { x: 12 }, head: { x: 24 }, armL: { z: 4, x: 4 }, armR: { z: -4, x: 4 } },
  shrug: { armL: { z: 28, x: 20 }, armR: { z: -28, x: 20 }, head: { z: 8 } },
  think: { armR: { x: 95, z: -20 }, head: { z: 10, x: -6 } },
  point: { armR: { x: 90, z: -6 }, head: { x: -4 }, body: { y: -6 } },
  lookUp: { head: { x: -26 }, body: { x: -4 } },
  lookDown: { head: { x: 26 } },
  lookLeft: { head: { y: 26 }, body: { y: 8 } },     // the head turns ~26 deg at most (its face card clears the body); the body helps
  lookRight: { head: { y: -26 }, body: { y: -8 } },
  shy: { head: { x: 16, y: 18 }, armL: { x: 28, z: -6 }, armR: { x: 28, z: 6 }, body: { x: 4 } },
  hug: { armL: { x: 80, z: -22 }, armR: { x: 80, z: 22 }, body: { x: 6 } },
  reach: { armL: { x: 150, z: 6 }, armR: { x: 150, z: -6 }, head: { x: -18 } },
  startled: { armL: { z: 40, x: -10 }, armR: { z: -40, x: -10 }, head: { x: -10 }, body: { x: -8 }, bodyY: 0.1 },
  bow: { body: { x: 28 }, head: { x: 10 }, armL: { x: 8 }, armR: { x: 8 } },
};
const JOINT_KEYS = ['x', 'y', 'z'];

/**
 * Bring a rig to life. rig: a character from cast/<name>/character.js (the contract in cast/README.md).
 * acting: [[t, pose name | pose object, transition s = 0.45, ease = 'inOut'], ...]; poses blend from the previous one.
 * faces: [[t, face name], ...] (replacement animation: one face card visible; blinks are automatic unless blink: false).
 * breathe: 0..1 idle breathing; walk: the stride amount (1 = the character's calm walk).
 * sides (flat puppets): [[t, 'left' | 'right' | 'auto'], ...] which way it faces on screen (auto: the way it walks).
 */
export function perform(rig, { blocking: B, acting = [], faces = [], sides = [], breathe = 1, blink = true, seed = 1, walk = 1 } = {}) {
  const flat = rig.kind === '2d';                       // a flat cut-out puppet: in-plane joints, faces the camera, flips
  const poses = { ...(flat ? {} : POSES), ...(rig.poses || {}) };
  const getPose = (p) => (typeof p === 'string' ? (poses[p] || (() => { throw new Error(`perform: no pose "${p}" (have: ${Object.keys(poses).join(', ')})`); })()) : p);
  const A = [[0, 'rest', 0], ...acting].map(([t, p, dur = 0.45, ease = 'inOut']) => ({ t, pose: getPose(p), dur, ease: EASE[ease] || EASE.inOut })).sort((a, b) => a.t - b.t);
  const F = [...faces].sort((a, b) => a[0] - b[0]);
  const hanging = new Set(rig.hanging || (flat ? [] : ['armL', 'armR', 'legL', 'legR']));
  const rest = {};
  for (const [name, j] of Object.entries(rig.joints)) rest[name] = { x: j.rotation.x, y: j.rotation.y, z: j.rotation.z, py: j.position.y };
  // blinks: seeded, every 2.6-4.4 s, 0.12 s long
  const blinks = []; { let r = (seed * 9301 + 49297) % 233280, t = 0.9; while (t < 600) { blinks.push(t); r = (r * 9301 + 49297) % 233280; t += 2.6 + 1.8 * r / 233280; } }

  // each key blends from the state the previous blend had reached when it started, to its own pose
  const startState = [];
  const stateAt = (i, t) => { const k = A[i], u = k.dur > 0 ? clamp01((t - k.t) / k.dur) : 1; return mixPose(i === 0 ? {} : startOf(i), k.pose, k.ease(u)); };
  const startOf = (i) => (startState[i] ||= stateAt(i - 1, A[i].t));
  const poseAt = (t) => { let i = 0; while (i < A.length - 1 && A[i + 1].t <= t) i++; return stateAt(i, t); };
  const faceAt = (t) => { let f = 'neutral'; for (const [ft, name] of F) if (ft <= t) f = name; return f; };

  // a flat puppet faces the camera (turned about the vertical only) and shows its side: it faces screen-right or
  // screen-left by the way it walks (or a `sides` key), flipping in ~0.08 s (one sliver frame at most: motion.md 9)
  let camAt = null, sideTrack = null;
  const SIDE_RATE = 60, FLIP = 0.08;
  const buildSides = () => {
    const dur = (B ? B.duration : 10) + 1, n = Math.ceil(dur * SIDE_RATE), S = new Int8Array(n), K = [...sides].sort((a, b) => a[0] - b[0]);
    let cur = rig.side ?? 1;
    for (let i = 0; i < n; i++) {
      const t = i / SIDE_RATE; let want = null;
      for (const [kt, v] of K) if (kt <= t && v !== 'auto') want = v === 'left' ? -1 : 1; else if (kt <= t) want = null;
      if (want === null && B && camAt && B.speed(t) > 0.4) {
        const a = B.at(t), b = B.at(t + 0.05), c = camAt(t), fx = c.tgt[0] - c.pos[0], fz = c.tgt[2] - c.pos[2];
        const rx = -fz, rz = fx, vx = b[0] - a[0], vz = b[2] - a[2], v = Math.hypot(vx, vz) || 1;   // screen right on the page
        const d = (vx * rx + vz * rz) / (v * (Math.hypot(rx, rz) || 1));
        if (Math.abs(d) > 0.3) want = Math.sign(d);
      }
      if (want !== null) cur = want; S[i] = cur;
    }
    return S;
  };
  const sideAt = (t) => {
    sideTrack ||= buildSides();
    const i = Math.max(0, Math.min(sideTrack.length - 1, Math.floor(t * SIDE_RATE))), s = sideTrack[i];
    let j = i; while (j > 0 && sideTrack[j - 1] === s) j--;
    if (j === 0) return s;
    const u = clamp01((t - j / SIDE_RATE) / FLIP); return -s + 2 * s * (u * u * (3 - 2 * u));   // through 0: the card turns
  };
  const update = (t) => {
    const g = rig.group, J = rig.joints;
    // blocking
    if (B) { const p = B.at(t); g.position.set(p[0], p[1], p[2]); if (!flat) g.rotation.y = B.heading(t) * D2R; }
    if (flat) {
      const c = camAt ? camAt(t) : null, p = g.position;
      if (c) g.rotation.y = Math.atan2(c.pos[0] - p.x, c.pos[2] - p.z);
      const s = sideAt(t); rig.flip.scale.x = Math.sign(s || 1) * Math.max(0.03, Math.abs(s));
    }
    const pose = poseAt(t);
    // the walk, from the distance walked (motion.md section 8: the planted foot never skates)
    const speed = B ? B.speed(t) : 0, gait = walk * Math.min(1, speed / (0.55 * (rig.walkSpeed || 1.9)));
    const phase = B ? (B.walked(t) / (rig.stepLen || 1.2)) * Math.PI : 0;
    const R = (rig.stepLen || 1.2) / (2 * (rig.legLen || 1.2));
    const leg = (ph) => { const u = ((ph / Math.PI) % 2 + 2) % 2, A0 = gait * R; if (u >= 1) return A0 * (3 - 2 * u); const e = u * u * (3 - 2 * u); return A0 * (2 * e - 1); };
    // a knee bends while its leg swings through (~40 deg at full stride) and stays nearly straight while it is planted
    const knee = (ph) => { const u = ((ph / Math.PI) % 2 + 2) % 2; return u < 1 ? gait * (38 * Math.sin(Math.PI * u) + 6) : gait * 5 * Math.sin(Math.PI * (u - 1)); };
    const walkAdd = flat ? {
      legF: { z: leg(phase) / D2R }, legB: { z: leg(phase + Math.PI) / D2R },        // in the picture plane: + swings forward
      shinF: { z: -knee(phase) }, shinB: { z: -knee(phase + Math.PI) },
      armF: { z: -18 * gait * Math.cos(phase) }, armB: { z: 18 * gait * Math.cos(phase) },
      foreF: { z: gait * (8 - 6 * Math.cos(phase)) }, foreB: { z: gait * (8 + 6 * Math.cos(phase)) },
      skirt: { z: 0.22 * (leg(phase) + leg(phase + Math.PI)) / 2 / D2R + 2.5 * gait * Math.sin(phase * 2 - 0.8) },
      body: { z: -3 * gait + 1.4 * gait * Math.sin(2 * phase) },
      head: { z: 1.6 * gait * Math.sin(2 * phase - 1.9) },
    } : {
      legL: { x: leg(phase) / D2R }, legR: { x: leg(phase + Math.PI) / D2R },
      armL: { x: 22 * gait * Math.cos(phase) }, armR: { x: -22 * gait * Math.cos(phase) },
      body: { z: 1.6 * gait * Math.sin(phase), x: 3.5 * gait },
      head: { x: 1.8 * gait * Math.sin(2 * phase - 1.9) },
    };
    const hop = (rig.human ? 0.012 : 0.033) * (rig.height || 3.6) * gait * Math.abs(Math.sin(phase));
    // idle breathing: two incommensurate sines, under a degree
    const br = breathe * (0.9 * Math.sin(t * 2.0) + 0.35 * Math.sin(t * 1.26 + 1.3));
    for (const [name, j] of Object.entries(J)) {
      const r0 = rest[name], p = pose[name] || {}, w = walkAdd[name] || {};
      const bx = name === 'body' ? br * 0.6 : name === 'head' ? -br * 0.5 : 0;
      if (flat) {   // in-plane only; the head card flips to look behind (lookBack 0..1: it narrows through edge-on and mirrors)
        j.rotation.set(r0.x, r0.y, r0.z + ((p.z || 0) + (w.z || 0) - bx * 0.6) * D2R);
        if (name === 'head') { const c = Math.cos(Math.PI * (pose.lookBack || 0)); j.scale.x = Math.sign(c || 1) * Math.max(0.03, Math.abs(c)); }
        continue;
      }
      const sx = hanging.has(name) ? -1 : 1;   // a hanging limb's forward swing is a negative x turn
      j.rotation.set(r0.x + sx * ((p.x || 0) + (w.x || 0) + bx) * D2R, r0.y + ((p.y || 0) + (w.y || 0)) * D2R, r0.z + ((p.z || 0) + (w.z || 0)) * D2R);
    }
    const liftJ = J.hips ? 'hips' : 'body';   // bodyY and the hop raise the hips (legs and all) when the rig has them
    if (J[liftJ]) J[liftJ].position.y = rest[liftJ].py + (pose.bodyY || 0) + hop;
    // the face: replacement cards, blinks on top
    if (rig.faces) {
      let f = faceAt(t);
      if (blink && rig.faces.blink && f !== 'closed' && blinks.some((b) => t >= b && t < b + 0.12)) f = 'blink';
      if (!rig.faces[f]) f = 'neutral';
      for (const [name, m] of Object.entries(rig.faces)) m.visible = name === f;
    }
  };
  // QA: pose the actor through its performance and list cards that cut into each other (mechanisms.md section 12)
  const clips = (duration, step = 0.25) => {
    const out = [];
    for (let t = 0; t <= duration; t += step) { update(t); for (const c of cardClips(rig.group)) out.push({ actor: rig.name, t: +t.toFixed(2), ...c }); }
    update(0); return out;
  };
  const bindCamera = (fn) => { camAt = fn; sideTrack = null; };
  return { update, clips, bindCamera, rig, at: (t) => (B ? B.at(t) : [rig.group.position.x, rig.group.position.y, rig.group.position.z]), aimY: rig.aimY ?? 1.8 };
}

function mixPose(a, b, e) {
  const out = {}, names = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const n of names) {
    if (n === 'bodyY' || n === 'lookBack') { out[n] = (a[n] || 0) + ((b[n] || 0) - (a[n] || 0)) * e; continue; }
    const pa = a[n] || {}, pb = b[n] || {}, o = {};
    for (const k of JOINT_KEYS) o[k] = (pa[k] || 0) + ((pb[k] || 0) - (pa[k] || 0)) * e;
    out[n] = o;
  }
  return out;
}

/** A wave as acting keys: the raised hand waves `times` times from t, then the arm comes down. arm 'R' or 'L'. */
export function waveKeys(t, { times = 3, beat = 0.28, arm = 'R' } = {}) {
  const [up, alt] = arm === 'R' ? ['wave', 'waveB'] : ['waveL', 'waveLB'];
  const k = [[t, up, 0.3, 'pop']];
  for (let i = 1; i <= times * 2; i++) k.push([t + 0.3 + (i - 1) * beat, i % 2 ? alt : up, beat * 0.9]);
  k.push([t + 0.3 + times * 2 * beat, 'rest', 0.5]);
  return k;
}

/** A THREE group helper for characters: a pivot at (x, y, z) under parent. */
export function pivot(parent, x = 0, y = 0, z = 0, name = '') { const p = new THREE.Group(); p.position.set(x, y, z); p.name = name; parent.add(p); return p; }
