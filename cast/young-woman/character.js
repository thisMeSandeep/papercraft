// YOUNG WOMAN: an everyday young woman in her mid-twenties. Shoulder-length dark-brown hair with a side-swept fringe;
// warm light-medium skin; a rust cardigan open over a cream blouse; a deep-teal midi skirt; dark-brown flats.
// A flat paper cut-out (studio/director/human2d.js), 3.4 units tall. Design notes: sheet.md.
import { buildHuman2D } from 'studio/director/human2d.js';

export const meta = { name: 'young-woman', height: 3.4, kind: '2d' };
export const SPEC = {
  name: 'young-woman', height: 3.4, build: 'f', hairStyle: 'shoulder',
  skin: '#dcae8c', hair: '#4a2e20', lips: '#b5625a', iris: '#4a2e1c',
  outfit: { top: '#b55f3c', topInner: '#f0e7d6', bottom: '#335f63', skirt: '#335f63', shoes: '#4a3226', sleeves: 'long', buttons: '#efe2c8' },
};
export function build(H, overrides = {}) { return buildHuman2D(H, { ...SPEC, ...overrides, outfit: { ...SPEC.outfit, ...(overrides.outfit || {}) } }); }
