# Sets

One folder per world. A set is built in code for any film that uses it, and fills only what that film's cameras see.

## The set contract (`set.js`)

```js
export const meta = { name, palette, stage: [x, z, r] };   // stage: the default clearing where actors work
export const harness = { ground, stock, bounds, light: {...}, lens: {...} };   // createHarness options
export function build(H, { seen, keep, seed }) { ...; return { path, pathAt, spots, life }; }
```

- `seen(x, z)`: from `directFilm(...).seen`. Place pieces only where it is true, which makes builds fast and dense.
- `keep`: `[[x, z, r], ...]` marks the episode needs clear (actors' paths and marks).
- Each set derives its own palette, light, shadow tint, ground features, pieces and life from its world. Never copy
  another set's hexes.
- Height comes from nested parallel cards (stepped hills, dunes, drifts), never raised blocks. Trees and other
  round upright pieces are crosses; houses are box folds; low things are cards facing the camera.
- Life: choose 3-5 kinds from the world (smoke, butterflies, birds, petals, bubbles...).

## Sets

- `paper-meadow/`: a spring meadow hamlet with a footpath, cottages, round trees, hedges, flowers, far hills,
  butterflies, chimney smoke, cloud shadows and birds. A neutral stage; the stage clearing is at (0, 0).
