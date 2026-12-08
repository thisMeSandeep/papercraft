# The cast

One folder per recurring character: `character.js` (the build) and `sheet.md` (the design). Characters are reused
across shorts, so a character is designed once, carefully, and then only acted.

## The rig contract

`build(H, options)` returns:

```js
{
  name: 'pip',
  group,                         // THREE.Group: feet on y = 0, faces +z; add it to H.scene
  joints: { hips, body, head, armL, armR, legL, legR },   // pivots (THREE.Group); any may be missing, extras allowed
  faces: { neutral, happy, sad, surprised, blink },       // replacement face cards (one visible at a time)
  poses: { ... },                // the character's own poses, merged over studio/director/cast.js POSES
  height, legLen, stepLen, walkSpeed, aimY,               // world units: walking math and where cameras aim
  hanging: ['armL', 'armR', 'legL', 'legR'],              // optional: limbs whose forward swing is a negative x turn
}
```

Conventions: the character's RIGHT is -x (it faces +z). Joint rotations in poses are degrees: x forward (a nod, a
lean, a limb swinging forward), y a turn to the character's left, z a roll; an arm's z raises it out to its side
(+ for armL, - for armR).

## Construction rules (from the papercraft skill, mechanisms.md section 12)

- Every part is a frontal card with a profile card behind it (a T, never a cross through the face).
- Limbs hang BESIDE the body on pivots just outside its outline, so they never sweep through it.
- Overlapping parts sit in their own layers, about 2 card thicknesses apart. The face is a layer well in front of
  the body, so the head can turn.
- Profile cards that share the centre plane must not overlap: trim them (`geomPts`) or set one a plane aside.
- Profile cards use `back: 'through'` so their eye and toes stay at the front when seen from either side.
- Faces are replacement cards: draw every expression as its own card at the same place. Expressions are where
  the acting lives, so give each character 5-8 strong ones.
- Name every card (`mesh.name`): the clipping report reads by name.
- Size: about 3.6 units tall (the papercraft hero scale); proportions toy-like, with a head about 1.3x natural.

## Checks for a new character

1. Turnaround stills: front, 3/4, side and back, at close and medium distance.
2. `tools/review.py` on a short that walks it and runs every pose: actor card clipping must read "none".
3. Every face reads at a medium shot (dist about 28) on a phone-sized still.

## sheet.md (one per character)

Name · one-line personality · what they want · silhouette (draw it in words: what makes it recognisable from a
shadow alone) · palette (3-5 hex, contrasting with the sets they appear in) · faces (list) · signature moves (a
walk, a habit, a gesture) · what they never do.

## Characters

- `stand-in/`: the blocking mannequin as a 3D paper model, and the worked example. Not for publishing.
- `stand-in-2d/`: the same mannequin as a flat paper cut-out puppet (compare: `comparisons/3d-vs-2d-cutout.mp4`).

## Flat cut-out puppets (`kind: '2d'`)

A flat puppet returns `kind: '2d'`, a `flip` group (it mirrors to face screen-left or screen-right) and in-plane
joints `{ hips, body, head, armF, armB, legF, legB }` (F = the near limb, B = the far one, drawn a step darker).
It always faces the camera, so its face always reads, and it flips to face the way it walks (`sides` keys in
perform() override this). Poses rotate in the picture plane (+ swings toward the way it faces); `lookBack: 1` flips
the head card to look behind. It ships its own pose set under the same names (wave, cheer, shrug, ...), so a script
written for one kind runs with the other. Draw the parts in three-quarter view facing right; layer them back arm,
back leg, body, front leg, head, front arm, about 0.06 apart; keep a raised front arm from crossing the face.
