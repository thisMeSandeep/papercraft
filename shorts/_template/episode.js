// EPISODE {{NUM}}: {{TITLE}}
// The shooting script. brief.md says why this film exists, story.md what happens beat by beat, shots.md how each
// shot is framed; this file makes them real, in the same order: timing, blocking, shots, harness, set, cast, acting,
// cues, score. Review: python3 tools/review.py shorts/{{SLUG}}   Final: python3 tools/render.py shorts/{{SLUG}}
import { createHarness } from 'papercraft/harness.js';
import { FLAP_PRESETS } from 'papercraft/lib/paper-sound.js';
import { directFilm, openingView } from 'studio/director/film.js';
import { blocking, perform, waveKeys } from 'studio/director/cast.js';
import { score, barSec } from 'studio/director/score.js';
import * as SET from 'sets/paper-meadow/set.js';
import * as HERO from 'cast/stand-in/character.js';

// ---- 1. timing: cut on the bars of the music -------------------------------------------------------------------
const BPM = 80, BAR = barSec(BPM);          // 80 bpm in 4/4: a bar is 3.0 s

// ---- 2. blocking: where each actor is, second by second (story.md's beats) --------------------------------------
const start = SET.pathAt(30), stage = SET.pathAt(50);
const heroWalk = blocking([
  { t: 0, at: [start.x, start.z], face: -60 },
  { t: 2.6, at: [start.x, start.z] },               // waits off the stage while the world rises
  { t: 6.2, at: [stage.x, stage.z] },               // walks in along the path
  { t: 6.4, face: 18 },                             // turns to the camera
]);

// ---- 3. shots (shots.md): one committed camera move each; azim/pitch in degrees, dist in world units -------------
const SHOTS = [
  { name: 'establish', dur: BAR, from: { at: [stage.x, 1.5, stage.z - 2], azim: 14, pitch: 52, dist: 64 }, to: { dist: 56, azim: 8 }, ease: 'drift', note: 'the world rises' },
  { name: 'walk-in', dur: BAR, from: { at: heroWalk, azim: -24, pitch: 44, dist: 30 }, to: { azim: -14, dist: 27 }, note: 'follow the hero in' },
  { name: 'hello', dur: BAR, from: { at: heroWalk, azim: 16, pitch: 42, dist: 20 }, to: { dist: 17 }, ease: 'out', note: 'close: the beat lands' },
  { name: 'out', dur: BAR, from: { at: [stage.x, 2, stage.z], azim: 18, pitch: 46, dist: 22 }, to: { pitch: 52, dist: 44, azim: 6 }, ease: 'smooth', note: 'crane up and out: room for the title' },
];

// ---- 4. the harness: the set's light and lens, the film's camera -------------------------------------------------
const H = createHarness({ ...SET.harness, autoOpen: false, roam: true, crossTurn: 32, flapVoicing: FLAP_PRESETS.soft, view: openingView(SHOTS) });

// ---- 5. the camera (before the set: the set fills only what these shots see) --------------------------------------
const hero = HERO.build(H);
H.scene.add(hero.group);
const heroPerf = perform(hero, {
  blocking: heroWalk,
  acting: [[6.5, 'lookLeft', 0.5], [7.2, 'lookRight', 0.6], [7.9, 'rest', 0.3], ...waveKeys(8.3, { times: 2 })],
  faces: [[0, 'neutral'], [7.9, 'surprised'], [8.25, 'happy']],
});
const film = directFilm(H, {
  shots: SHOTS,
  actors: [heroPerf],
  cues: [[0.4, () => H.setOpen(true)]],
  score: score({
    bpm: BPM, mood: 'gentle', progression: ['G', 'Em', 'C', 'D', 'G'],
    melody: [[['D4', 1, 0.7], ['B3', 2.5, 0.6]], [['G3', 0.5], ['B3', 2], ['E4', 3, 0.8]], [['E4', 0.5], ['G4', 2, 0.9], ['E4', 3.5, 0.6]], [['F#4', 0.5], ['A4', 1.5, 0.9], ['D4', 3, 0.7]], [['G4', 0, 1]]],
    stings: [{ t: 8.25, notes: ['D5', 'G5'], kind: 'harp' }],
    runs: [{ t: 0.5, notes: ['G3', 'B3', 'D4', 'G4', 'B4'] }],
  }),
});

// ---- 6. the set, filled where the film looks, clear where the actors work -----------------------------------------
SET.build(H, { seen: film.seen, keep: [[start.x, start.z, 2.5], [stage.x, stage.z, 3.2]] });

H.start();
