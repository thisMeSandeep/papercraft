# The Paper Shorts pipeline

Wordless papercraft shorts: Reels first (9:16), longer films later. Every film is code, so every film can be
re-rendered, re-cut, re-timed and re-titled at any point. This page is the handbook: the stages, who decides what,
the commands, and the quality gates.

```
paper-craft/
  PIPELINE.md            this handbook
  studio/                the engine, shared by every film (one copy: fix it once, every film gets it)
    harness.js, lib/     the papercraft kit (paper, cards, hinges, light, lens, life, sound, music)
    director/film.js     shot lists -> camera, lens, cues, continuity check
    director/cast.js     blocking + performance: walks, poses, faces, blinks, breathing; the clipping check
    director/score.js    music in names: chords, notes, moods -> the felt-piano score
    fonts/               the licensed / OFL font for title cards (put one here before publishing)
  cast/                  the recurring characters: one folder each (character.js + sheet.md)
  sets/                  reusable worlds: one folder each (set.js): ground, light, lens, pieces, life
  shorts/
    _template/           copied for every new short
    001-.../             one folder per short (tools/new_short.py makes them)
      brief.md           stage 1: the idea
      story.md           stage 2: the beats
      shots.md           stage 3: the shot list
      episode.js         stage 4-6: the shooting script (blocking, acting, shots, score)
      titles.json        stage 8: on-screen text, per language
      frames/            review stills and sheets (scratch)
      out/               masters and finished files (what gets published)
  tools/
    new_short.py         start a short
    review.py            checks + stills of every shot + contact sheet + style gates
    render.py            the master (picture + paper sounds + score) -> the finish
    finish.py            title cards burned in, once per language
```

## The stages

| # | Stage | Output | Who decides | Done when |
|---|-------|--------|-------------|-----------|
| 1 | **Idea** | `brief.md` | you | logline, feeling, paper metaphor and last image are each one clear line |
| 2 | **Story** | `story.md` | you + Claude | every beat is something we SEE; it reads with the sound off |
| 3 | **Shot list** | `shots.md` | Claude proposes, you approve | one camera move per shot, cut on bars, timing adds up |
| 4 | **Assets** | `cast/`, `sets/` | you approve the designs | each new character passes its turnaround and clipping check; the set's test still passes the gates |
| 5 | **Blocking** (animatic) | `episode.js` with the stand-in | Claude | `review.py` sheet: timing, framing and staging read |
| 6 | **Performance** | `episode.js`: real cast, poses, faces | Claude, notes from you | the acting reads on the sheet; no clipping |
| 7 | **Score and sound** | the `score({...})` in episode.js | Claude, notes from you | music hits the beats; paper sounds sit under it |
| 8 | **Finish** | `titles.json` | you (the words) | text inside the clear box, one line at most |
| 9 | **Master and QC** | `out/*.mp4` | you sign off | the QC checklist below passes |
| 10 | **Publish** | caption, cover frame, hashtags | you | |

Stages 1-3 are cheap: argue there, not in stage 6. A short changes most when the idea changes, so lock the brief
before building anything.

## Commands

```bash
python3 tools/new_short.py "The Folded One"      # stage 1: shorts/00N-the-folded-one/ from the template
.venv/bin/python tools/review.py 002             # stages 5-7: checks, stills, contact sheet, style gates
.venv/bin/python tools/review.py 002 --only hello --at 0.1,0.5,0.9    # one shot, three moments
.venv/bin/python tools/render.py 002             # stage 9: 9:16 master + finished file per language
.venv/bin/python tools/render.py 002 --size 1080p     # the same film framed 16:9 (YouTube long form)
.venv/bin/python tools/finish.py 002 --lang es   # stage 8 again, without re-rendering the film
```

Open a film live: from the studio root, `python3 -m http.server 8000`, then
`http://localhost:8000/shorts/002-.../index.html?aspect=9:16` (click once for sound).

## Directing in code (episode.js)

**Timing.** Plan in bars of the music: at 80 bpm a 4/4 bar is 3 s. Reels: 20-45 s; the hook lands before 2 s.

**Blocking**: where an actor stands and walks, as keys in time:
```js
const pip = blocking([
  { t: 0, at: [12, 4], face: -60 },      // stands, turned to its right
  { t: 2.0, at: [12, 4] },               // holds
  { t: 5.0, at: [0, 0] },                // walks there, arriving at 5.0 s
  { t: 5.2, face: 18 },                  // turns to face the camera (face = the shot's azim)
]);
```

**Shots**: one committed move each; `to` overrides any field of `from`:
```js
{ name: 'meet', dur: 3, from: { at: pip, azim: 16, pitch: 42, dist: 20 }, to: { dist: 16 }, ease: 'out' }
```
`at: [x, y, z]` a fixed point · `at: pip` follows the actor · `to: { dist }` push or pull · `to: { azim }` orbit ·
`to: { pitch, dist }` crane. Close 16-20, medium 26-32, wide 45-65. Eases: inOut, smooth, out, land, drift (still
moving at the cut), in.

**Acting**: poses blend over a transition; faces swap on the frame (replacement animation, like stop-motion):
```js
perform(rig, {
  blocking: pip,
  acting: [[5.4, 'lookLeft', 0.5], [6.1, 'shy', 0.6, 'sag'], ...waveKeys(7.0, { times: 2 })],
  faces:  [[0, 'neutral'], [6.0, 'sad'], [7.0, 'happy']],
})
```
Poses every character knows (studio/director/cast.js `POSES`): rest, wave, cheer, jump, crouch, slump, shrug, think,
point, lookUp, lookDown, lookLeft, lookRight, shy, hug, reach, startled, bow. A character can add its own. Eases for
acting: inOut, out, in, pop (fast with a ~10 % overshoot: paper snapping up), sag (heavy). Comedy is timing: hold
still for a beat before the gag, then pop.

**Cues**: anything at a time: `[0.4, () => H.setOpen(true)]` raises the world; `H.fold(handle)` raises one piece.

**Score**: chords and notes by name; one mood per film:
```js
score({ bpm: 80, mood: 'playful', progression: ['C', 'Am', 'F', 'G'],
        melody: [[['E4', 0.5], ['G4', 2]], ...],                     // per bar: [note, beat, velocity]
        stings: [{ t: 7.0, notes: ['C5', 'E5'], kind: 'harp' }] })   // a pluck on the gag
```
Moods: gentle, hopeful, playful, tender, still.

## Quality gates (QC before anything is published)

Automatic (`review.py` / `render.py` print these):
- [ ] no page errors
- [ ] camera continuity OK (no jumps except the planned cuts)
- [ ] actor card clipping: none
- [ ] the MP4's frame count adds up; audio: music leads, paper about 18 dB under it, -16 LUFS

By eye, on the contact sheet and the finished file:
- [ ] the hook frame (0-2 s) is striking on its own
- [ ] faces and text sit inside the red clear box (platform buttons and captions cover the rest)
- [ ] every beat reads with the sound OFF
- [ ] the subject is in the sharp band in every shot; something moves in every frame
- [ ] no card seen edge-on; every standing piece touches the ground; shadows are coloured, never grey
- [ ] the last image is held 1.5-2 s
- [ ] text: at most one line, earned, in a licensed font

## Making the cast and the sets

- **A character** is `cast/<name>/character.js` exporting `build(H)` and returning the rig contract
  (cast/README.md). Start by copying `cast/stand-in`. Design it first in `sheet.md`: silhouette, palette, faces,
  personality, how it moves. Check it with a turnaround (front, 3/4, side, back) and its clipping report.
- **A set** is `sets/<name>/set.js` exporting `meta`, `harness` and `build(H, { seen, keep })` (sets/README.md).
  Its palette, light and life come from that world; it fills only what the film's cameras see and keeps the
  actors' marks clear.

## Known limits (honest list)

- Builds take 10-17 s per load at Reel size (about 400-800 printed cards); a review run is about a minute.
- The stand-in's raised arm sits a little off the shoulder (the arm pivots beside the body so it never cuts
  through it); characters with sleeves or capes can hide this.
- Head turns are limited to ~26° (the face card would cut into the body beyond that); the body turns to help.
- No lip sync and no dialogue, by design.
- Title cards are drafted in Georgia until a licensed font is placed in `studio/fonts/` and named in titles.json.
