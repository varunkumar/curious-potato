// The door to the animals. A scene asks for an animal by name, puts `mesh` in the world and calls `animate` for each frame.
import { DoubleSide } from 'three';
import { BEASTS, COAT, beast } from './beasts.js';
import { BIRDS, bird, flock as air } from './birds.js';
import { spawn } from './mesh.js';

export { animate, stroll, loop } from './move.js';

const PLAIN = { elephant: 0x79716a, tiger: 0xcf7a28, leopard: 0xd9a65a, chital: 0xb9733a, sambar: 0x6b4c36, gaur: 0x33231b, zebu: 0xd9d2c6, 'zebu-red': 0xa5623a, buffalo: 0x4a4542, bear: 0x241c17, dhole: 0xb9632c, macaque: 0x94805f, langur: 0x2a2320, mugger: 0x77704a, birds: 0xd8d2c4 };
// The coat pictures are in the art folder of the scene, with these names.
export function coat(paint, name) {
  const m = paint.material(name, { color: PLAIN[name], map: name, shine: name === 'mugger' || name === 'buffalo' ? 0.4 : 0.15 });
  m.vertexColors = true;
  if (name === 'birds') m.side = DoubleSide; // the feathers are flat
  return m;
}
// `look` picks another coat, for example a red zebu. `far(true)` changes to the body with fewer triangles.
export function animal(paint, kind, look = COAT[kind] ?? (BIRDS[kind] ? 'birds' : kind)) {
  const make = BEASTS[kind] ? beast : bird, near = make(kind), a = spawn(near, coat(paint, look));
  // An animal that is out of sight leaves the scene, so its bones and triangles cost nothing.
  const show = (yes, parent) => { if (yes !== (a.mesh.parent === parent)) { if (yes) parent.add(a.mesh); else a.mesh.removeFromParent(); } return yes; };
  return Object.assign(a, { kind, show, far(yes) { a.mesh.geometry = yes ? make(kind, true).geometry : near.geometry; } });
}
export const flock = (paint, parent, kind, count, shadow) => air(parent, kind, coat(paint, 'birds'), count, shadow);
