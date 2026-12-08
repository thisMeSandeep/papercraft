// CAST MODEL SHEET: the leads on plain paper under the world's light, for design review (not a film).
//   ?view=lineup              both, full figure, facing each other
//   ?view=faces&who=young-man  a close-up whose face changes every second (capture a still per second)
//   ?view=poses&who=...        full figure, a pose every 1.5 s
//   ?view=walk&who=...         walking across (stills every 0.2 s show the stride)
import { createHarness } from 'papercraft/harness.js';
import { perform, blocking } from 'studio/director/cast.js';
import { FACES } from 'studio/director/human2d.js';
import * as MAN from 'cast/young-man/character.js';
import * as WOMAN from 'cast/young-woman/character.js';

const q = new URLSearchParams(location.search), VIEW = q.get('view') || 'lineup', WHO = q.get('who') || 'young-man';
const CAST = { 'young-man': MAN, 'young-woman': WOMAN };
export const POSE_LIST = ['rest', 'wave', 'cheer', 'shrug', 'think', 'point', 'phone', 'shy', 'facepalm', 'slump', 'sit', 'bow'];
const H = createHarness({ ground: '#ddd6c2', stock: '#f4efe2', autoOpen: false, roam: true, view: { pitch: 10, dist: 14, target: [0, 1.8, 0] },
  light: { key: '#fff0d8', keyIntensity: 2.8, keyDir: [-0.7, 0.9, 0.9], fill: '#ece6d8', fillIntensity: 1.0, fillDir: [0.4, 0.5, 1.0], sky: '#f4ecd8', ground: '#a8a078', skyIntensity: 0.5, leak: '#8a5a32' },
  lens: { saturation: 0.98, exposure: 0.86, contrast: 1.08, vignette: 0.04, hazeAmount: 0 } });
H.printGround(({ washes }) => washes(['#ddd6c2', '#d6cfba', '#e2dcc8']));

const actors = [];
const add = (mod, x, opts = {}) => { const rig = mod.build(H); H.scene.add(rig.group); rig.group.position.set(x, 0, 0); const p = perform(rig, { blink: false, breathe: 0, ...opts }); actors.push(p); return p; };
let cam = { at: [0, 1.85, 0], dist: 13, pitch: 6 };
if (VIEW === 'lineup') {
  add(MAN, -1.2, { sides: [[0, 'right']], faces: [[0, 'smile']] });
  add(WOMAN, 1.2, { sides: [[0, 'left']], faces: [[0, 'smile']] });
} else if (VIEW === 'faces') {
  const r = CAST[WHO].meta.height, faceY = 3.3 * r / 3.6;
  add(CAST[WHO], 0, { faces: FACES.map((f, i) => [i, f]), sides: [[0, 'right']] });
  cam = { at: [0.05, faceY, 0], dist: 2.4, pitch: 3, near: 0.5 };
} else if (VIEW === 'poses') {
  add(CAST[WHO], 0, { acting: POSE_LIST.map((p, i) => [i * 1.5, p, 0.01]), faces: [[0, 'neutral'], [1.5, 'smile'], [3, 'laugh'], [4.5, 'worried'], [6, 'neutral'], [7.5, 'smile'], [9, 'neutral'], [10.5, 'worried'], [12, 'annoyed'], [13.5, 'sad'], [15, 'neutral'], [16.5, 'smile']], sides: [[0, 'right']] });
  cam = { at: [0.3, 1.8, 0], dist: 9.5, pitch: 6 };
} else if (VIEW === 'walk') {
  const B = blocking([{ t: 0, at: [-4, 0], face: 90 }, { t: 0.5, at: [-4, 0] }, { t: 4.5, at: [4, 0] }]);
  add(CAST[WHO], 0, { blocking: B, sides: [[0, 'right']], breathe: 1 });
  cam = { at: [0, 1.7, 0], dist: 9.5, pitch: 6 };
}
for (const a of actors) { a.rig.group.rotation.y = 0; H.onStep((t) => { a.update(t); a.rig.group.rotation.y = 0; }); H.onRestart(() => a.update(0)); a.update(0); }
H.setCameraController((t, dt, ctx) => {
  const [x, y, z] = cam.at, p = cam.pitch * Math.PI / 180;
  if (cam.near && ctx.camera.near !== cam.near) { ctx.camera.near = cam.near; ctx.camera.updateProjectionMatrix(); }
  ctx.target.set(x, y, z); ctx.camera.position.set(x, y + Math.sin(p) * cam.dist, z + Math.cos(p) * cam.dist); ctx.camera.lookAt(x, y, z);
  ctx.setFocus(x, y, z); ctx.post.o.focusBand = 0.9; ctx.fitShadow(ctx.lights, ctx.target);
});
window.__film = { duration: 20, fps: 30, cuts: [], shots: [{ name: VIEW, t0: 0, t1: 20, note: '' }], continuity: { ok: true, issues: [] }, clips: () => [] };
H.start();
