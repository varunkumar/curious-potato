// Small helpers that the scenes share.
import * as THREE from 'three';

export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export const box = (parent, w, h, d, material, x, y, z) => mesh(parent, new THREE.BoxGeometry(w, h, d), material, x, y, z);

// Where an object that starts at `z` is, after the world moved. The world repeats after `length`.
export const wrap = (z, moved, length = 48, ahead = 38) => ((((z + moved + ahead) % length) + length) % length) - ahead;
