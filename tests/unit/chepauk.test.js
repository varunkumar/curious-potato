import { expect, test } from 'vitest';
import * as THREE from 'three';
import * as kit from '../../pocket-worlds/kit.js';
import create from '../../pocket-worlds/scenes/chepauk.js';

const build = () => create({ THREE, paint: { material: () => new THREE.MeshStandardMaterial() }, art: () => Promise.resolve(null), kit });
const meshes = (made) => {
  const list = [];
  for (const root of Object.values(made)) root?.traverse?.((o) => { if (o.isMesh) list.push(o); });
  return list;
};

test('each of the six floodlight towers carries a full bank of lamps', () => {
  expect(meshes(build()).map((o) => o.count)).toContain(6 * 70);
});

test('the roof is a row of tall pointed cones', () => {
  const cone = meshes(build()).find((o) => o.isInstancedMesh && o.count === 48);
  cone.geometry.computeBoundingBox();
  const { min, max } = cone.geometry.boundingBox;
  expect(max.y - min.y).toBeGreaterThan(3); // it was 1.6 as a row of low humps
});

test('no two walls of the tunnel to the ground share a plane, so they do not flicker', () => {
  const made = build(), list = meshes(made).filter((o) => !o.isInstancedMesh);
  for (const root of Object.values(made)) root?.updateMatrixWorld?.(true);
  const ray = new THREE.Raycaster();
  const fights = [];
  for (const side of [-1, 1]) for (const r of [21.5, 21.8, 22.1, 22.4]) for (const y of [0.3, 1.1]) {
    ray.set(new THREE.Vector3(0, y, -r), new THREE.Vector3(side, 0, 0));
    const [first, next] = ray.intersectObjects(list, false);
    if (next && next.distance - first.distance < 0.004 && next.object !== first.object) fights.push([side, r, y]);
  }
  expect(fights).toEqual([]);
});
