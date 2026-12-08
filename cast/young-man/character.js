// YOUNG MAN: an everyday young man in his mid-twenties. Short, slightly tousled dark hair; warm medium-brown skin;
// a washed-denim overshirt open over a cream tee, sleeves rolled to the elbow; charcoal trousers; off-white sneakers.
// A flat paper cut-out (studio/director/human2d.js), 3.6 units tall (~7 heads). Design notes: sheet.md.
import { buildHuman2D } from 'studio/director/human2d.js';

export const meta = { name: 'young-man', height: 3.6, kind: '2d' };
export const SPEC = {
  name: 'young-man', height: 3.6, build: 'm', hairStyle: 'short',
  skin: '#c08a66', hair: '#2b211c', lips: '#a8675c', iris: '#3e2a1c',
  outfit: { top: '#5d7a98', topInner: '#ece4d4', bottom: '#4a4746', shoes: '#e9e3d6', sole: '#b8afa0', sleeves: 'rolled', buttons: '#e4dccb' },
};
export function build(H, overrides = {}) { return buildHuman2D(H, { ...SPEC, ...overrides, outfit: { ...SPEC.outfit, ...(overrides.outfit || {}) } }); }
