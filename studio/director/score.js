// Scoring helpers: write music in names (chords 'D', 'Bm', 'F#m7'; notes 'A3') and let these build the felt-piano
// score that paper-music.js renders. A bar is `beats` beats; at 80 bpm a 4/4 bar is 3 s, so cut on the bars.
//
//   const SCORE = score({
//     bpm: 80, mood: 'gentle',
//     progression: ['D', 'Bm', 'G', 'A', 'D'],
//     melody: [ ['A3', 1, .75], ['F#3', 2.5] ],  [ ['F#3', .5], ['A3', 2], ['B3', 3] ], ... ],   // per bar: [note, beat, vel]
//     stings: [ { t: 3.45, note: 'A4', kind: 'bell' }, { t: 6.1, notes: ['D5', 'F#5'], kind: 'harp' } ],
//     runs: [ { t: 0.6, notes: ['D3', 'F#3', 'A3', 'D4', 'F#4'] } ],          // a quick harp arpeggio
//   });
//
// Moods set the accompaniment pattern, the room and the levels: gentle (rolling broken chords), hopeful (wider
// rolls, a brighter room), playful (short plucked off-beats: comedy), tender (sparse, a long room), still (one chord a bar).
const NAMES = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };

/** 'A3' -> 57 (MIDI; C4 = 60). Numbers pass through. */
export function note(n) {
  if (typeof n === 'number') return n;
  const m = /^([A-G][#b]?)(-?\d)$/.exec(n.trim());
  if (!m) throw new Error(`score: bad note "${n}" (use e.g. A3, F#4, Bb2)`);
  return 12 * (Number(m[2]) + 1) + NAMES[m[1]];
}

/** 'Bm' -> a spread voicing [root, fifth, third + 12, fifth + 12] with the root in G1..F#2 (warm, never muddy). */
export function chord(name) {
  const m = /^([A-G][#b]?)(m(?!aj))?(maj7|7|sus2|sus4|add9)?$/.exec(name.trim());
  if (!m) throw new Error(`score: bad chord "${name}" (use e.g. D, Bm, F#m, G7, Asus4, Cmaj7)`);
  let root = 24 + NAMES[m[1]]; if (root < 31) root += 12;                 // G1 (31) .. F#2 (42)
  const minor = !!m[2], ext = m[3] || '';
  let third = minor ? 3 : 4; if (ext === 'sus2') third = 2; if (ext === 'sus4') third = 5;
  const v = [root, root + 7, root + 12 + third, root + 19];
  if (ext === '7') v.push(root + 22); if (ext === 'maj7') v.push(root + 23); if (ext === 'add9') v.push(root + 26);
  return v;
}

const MOODS = {
  gentle: { pattern: [[0, 0], [0.5, 1], [1, 2], [1.5, 3], [2.5, 2], [3.5, 1]], bassVel: [0.3, 0.16], wet: 0.36, reverb: 2.6, melodyVel: 0.24, gain: 0.6 },
  hopeful: { pattern: [[0, 0], [0.5, 1], [1, 2], [1.5, 3], [2, 4], [2.5, 3], [3, 2], [3.5, 1]], bassVel: [0.3, 0.15], wet: 0.4, reverb: 2.8, melodyVel: 0.26, gain: 0.6 },
  playful: { pattern: [[0, 0], [1, 2], [1.5, 3], [2, 1], [3, 2], [3.5, 3]], bassVel: [0.28, 0.13], wet: 0.24, reverb: 1.6, melodyVel: 0.24, gain: 0.58 },
  tender: { pattern: [[0, 0], [1, 2], [2, 3], [3, 2]], bassVel: [0.24, 0.12], wet: 0.44, reverb: 3.2, melodyVel: 0.2, gain: 0.58 },
  still: { pattern: [[0, 0], [0.04, 1], [0.08, 2], [0.12, 3]], bassVel: [0.22, 0.14], wet: 0.46, reverb: 3.4, melodyVel: 0.2, gain: 0.56 },
};
export const SCORE_MOODS = Object.keys(MOODS);

/**
 * Build a renderScoreOffline score. progression: chord names, one per bar (null = a silent bar). melody: one array per
 * bar of [note, beat, vel 0..1 = 1]. stings: timed single notes or chords ({ t, note | notes, kind: piano|harp|bell,
 * vel }). runs: harp arpeggios ({ t, notes, step }). beats: 4 (3 for a waltz). startOffset: seconds before bar 1.
 */
export function score({ bpm = 80, mood = 'gentle', beats = 4, progression = [], melody = [], stings = [], runs = [], startOffset = 0, seed = 5, fadeIn = 0.2, fadeOut = 1.4, gain = null } = {}) {
  const M = MOODS[mood] || MOODS.gentle;
  const bars = progression.map((name, i) => {
    const mel = (melody[i] || []).map(([n, b, k = 1]) => [b, note(n), M.melodyVel * k]);
    if (!name) return { beats, melody: mel };
    const c = chord(name);
    const bass = M.pattern.filter(([b]) => b < beats).map(([b, tone], j) => [b, c[Math.min(tone, c.length - 1)], j ? M.bassVel[1] : M.bassVel[0]]);
    return { beats, bass, melody: mel };
  });
  const notes = [];
  for (const s of stings) for (const n of (s.notes || [s.note])) notes.push({ t: s.t, midi: note(n), kind: s.kind || 'piano', vel: s.vel ?? (s.kind === 'bell' ? 0.08 : s.kind === 'harp' ? 0.14 : 0.22), dur: s.dur });
  return {
    bpm, startOffset, seed, fadeIn, fadeOut, gain: gain ?? M.gain, wet: M.wet, reverbDuration: M.reverb, bars, notes,
    flourishes: runs.map((r) => ({ t: r.t, notes: r.notes.map(note), step: r.step ?? 0.11, vel: r.vel ?? 0.12 })),
  };
}

/** Seconds per bar at a tempo: plan shot lengths in bars (80 bpm 4/4: 3 s; 90: 2.67 s; 72: 3.33 s). */
export const barSec = (bpm, beats = 4) => beats * 60 / bpm;
