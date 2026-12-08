// The director: a film is a SHOT LIST. Each shot is one committed camera move over its duration; the director turns
// the list into the harness's camera controller, runs the continuity check, sets the lens per shot, wires the cues,
// the actors and the score, and publishes the shot list (window.__film) for the review and render tools.
//
//   const film = directFilm(H, {
//     shots: [
//       { name: 'establish', dur: 3.0, from: { at: [0, 1, 0], azim: 10, pitch: 50, dist: 60 }, to: { dist: 48 }, ease: 'drift' },
//       { name: 'meet', dur: 2.5, from: { at: pip, azim: -20, pitch: 42, dist: 20 }, to: { azim: -8, dist: 16 } },
//     ],
//     actors: [pipPerf],                 // perform(...) results: posed every step
//     cues: [[0.4, () => H.setOpen(true)], { shot: 'meet', at: 0.5, fn: () => H.fold(door) }],
//     score: SCORE,                      // a renderScoreOffline score (studio/director/score.js builds one)
//   });
//
// A framing is { at, azim, pitch, dist }:
//   at     [x, y, z] the point the camera looks at; or an actor (anything with .at(t)): the camera follows it, aimed
//          at its chest (actor.aimY); or a function t => [x, y, z]
//   azim   degrees round the target (0: the camera sits at +z looking toward -z; +: it swings toward +x)
//   pitch  degrees down (40-55 is the papercraft lens; under 40 only with backdrop flats closing the frame's top)
//   dist   world units from the target (the hero is 3.6 tall: ~16-22 is a close shot, ~30 medium, 50-70 a wide)
// A shot is { name, dur, from, to?, ease?, focus?, band?, drift?, lift?, note? }: `to` overrides any field of `from`
// (a push: to { dist }, an orbit: to { azim }, a crane: to { pitch, dist }); `ease` names a curve in EASE; `focus` is
// where the lens is sharp (default: the shot's `at`); `band` the sharp band (0.3 default, wider for a group).
import * as THREE from 'three';
import { polarCameraPos, checkContinuity } from 'papercraft/lib/paper-motion.js';
import { renderScoreOffline } from 'papercraft/lib/paper-music.js';

export const EASE = {
  linear: (u) => u,
  inOut: (u) => u * u * (3 - 2 * u),                       // eased in and out: a move that starts and lands
  smooth: (u) => u * u * u * (u * (u * 6 - 15) + 10),      // a softer start and landing
  in: (u) => u * u,                                        // accelerates into the cut
  out: (u) => 1 - (1 - u) * (1 - u),                       // starts moving, settles
  drift: (u) => 0.55 * u + 0.45 * u * u,                   // already moving, still moving at the cut (never parks)
  land: (u) => 1 - Math.pow(1 - u, 3),                     // a fast move that lands softly
};
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const D2R = Math.PI / 180;

/** Resolve a framing's `at` at time t: an array, an actor (follows it, aimed at its chest) or a function. */
export function resolveAt(at, t) {
  if (Array.isArray(at)) return at;
  if (typeof at === 'function') return at(t);
  if (at && typeof at.at === 'function') { const p = at.at(t); return [p[0], p[1] + (at.aimY ?? 1.6), p[2]]; }
  throw new Error('director: a framing needs `at`: [x, y, z], an actor or a function of time');
}

/** The shot list with start and end times. */
export function timeline(shots) {
  let t = 0;
  return shots.map((s, i) => {
    if (!(s.dur > 0)) throw new Error(`director: shot ${i} (${s.name || 'unnamed'}) needs a duration`);
    const o = { ...s, name: s.name || `shot${i + 1}`, index: i, t0: t, t1: t + s.dur };
    t += s.dur; return o;
  });
}

/** One shot's framing at time t: { tgt, azim (deg), pitch (deg), dist }. */
export function framingAt(shot, t) {
  const u = clamp01((t - shot.t0) / shot.dur), e = (EASE[shot.ease || 'inOut'] || EASE.inOut)(u);
  const A = shot.from, B = { ...shot.from, ...(shot.to || {}) };
  const a = resolveAt(A.at, t), b = B.at === A.at ? a : resolveAt(B.at, t);
  return {
    tgt: [lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)],
    azim: lerp(A.azim ?? 0, B.azim ?? A.azim ?? 0, e),
    pitch: lerp(A.pitch ?? 46, B.pitch ?? A.pitch ?? 46, e),
    dist: lerp(A.dist ?? 40, B.dist ?? A.dist ?? 40, e),
  };
}

/** The harness's opening view from the first shot (pass as createHarness({ view })). Arrays only: an actor's
 *  position is not known before the cast is built, so give the first shot's `from.at` as coordinates. */
export function openingView(shots) {
  const f = shots[0].from, at = Array.isArray(f.at) ? f.at : [0, 1.5, 0];
  return { target: at, yaw: f.azim ?? 0, pitch: f.pitch ?? 46, dist: f.dist ?? 40 };
}

export function directFilm(H, { shots, actors = [], cues = [], score = null, fps = 30, drift = 0.06, sampleEvery = 0.5 } = {}) {
  const T = timeline(shots), duration = T[T.length - 1].t1, cuts = T.slice(1).map((s) => s.t0);
  const shotAt = (t) => T.find((s) => t < s.t1) || T[T.length - 1];
  const camAt = (t) => {
    const s = shotAt(t), f = framingAt(s, t);
    const pos = polarCameraPos({ target: f.tgt, azim: f.azim * D2R, pitchDeg: f.pitch, dist: f.dist, time: t, drift: s.drift ?? drift });
    return { ...f, pos, shot: s };
  };
  // a tall frame (a Reel) lifts the subject to ~42 % from the top, clear of the platform's captions (formats.md 5)
  const liftFor = (s) => (s.lift ?? (H.frame.tall ? 0.16 : 0));
  const aim = (camera, f, s) => {
    camera.position.set(...f.pos); camera.lookAt(...f.tgt);
    const lift = liftFor(s);
    if (lift) camera.rotateX(-Math.atan(lift * Math.tan(camera.getEffectiveFOV() * D2R / 2)));
  };

  // continuity: every shot checked on its own; the cuts are the ones we mean
  const check = checkContinuity((t) => { const c = camAt(t); return { pos: c.pos, yaw: c.azim * D2R, dist: c.dist, pitchDeg: c.pitch }; }, { duration, fps, cuts });
  if (!check.ok) console.warn('director: the camera path jumps', JSON.stringify(check.issues.slice(0, 5)));

  // what the film's cameras see (sampled): fill and dress only there
  const filmCams = [];
  for (let t = 0; t <= duration + 1e-6; t += sampleEvery) {
    const c = camAt(Math.min(t, duration - 1e-3));
    const cam = new THREE.PerspectiveCamera(H.frame.fovY, H.frame.aspect, 1, 600);
    aim(cam, c, c.shot); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); filmCams.push(cam);
  }
  const _v = new THREE.Vector3();
  const seen = (x, z, m = 0.1, y = 1) => filmCams.some((cam) => { _v.set(x, y, z).project(cam); return _v.z < 1 && Math.abs(_v.x) < 1 + 2 * m && _v.y > -1 - m * 2 && _v.y < 1 + m; });

  // the camera on the controller; the lens follows each shot's focus and band
  H.setCameraController((t, dt, ctx) => {
    const c = camAt(t), s = c.shot;
    ctx.target.set(...c.tgt); aim(ctx.camera, c, s);
    const fp = s.focus === undefined ? c.tgt : resolveAt(s.focus, t);
    ctx.setFocus(fp[0], fp[1], fp[2]);
    ctx.post.o.focusBand = s.band ?? 0.3;
    ctx.fitShadow(ctx.lights, ctx.target);
  });

  // cues: [t, fn] or { t, fn } or { shot: 'name', at: seconds into it, fn }
  for (const c of cues) {
    const [t, fn] = Array.isArray(c) ? c : [c.shot ? T.find((s) => s.name === c.shot).t0 + (c.at || 0) : c.t, c.fn];
    H.cue(t, fn);
  }
  for (const a of actors) { a.bindCamera?.(camAt); H.onStep((t) => a.update(t)); H.onRestart(() => a.update(0)); a.update(0); }
  if (score) H.setMusicRenderer((sec, sr, from) => renderScoreOffline(score, sec, { sampleRate: sr, from }));

  // the shot list and the checks, for tools/review.py and tools/render.py
  window.__film = {
    duration, fps, cuts,
    shots: T.map((s) => ({ name: s.name, t0: +s.t0.toFixed(3), t1: +s.t1.toFixed(3), note: s.note || '' })),
    continuity: { ok: check.ok, issues: check.issues.slice(0, 8) },
    clips: () => actors.flatMap((a) => (a.clips ? a.clips(duration) : [])),
  };
  return { duration, cuts, shots: T, camAt, seen, shot: (name) => T.find((s) => s.name === name) };
}
