import { expect, test } from 'vitest';
import * as THREE from 'three';
import * as kit from '../../pocket-worlds/kit.js';
import { viewOf } from '../../pocket-worlds/camera.js';

async function build(id) {
  const { default: create } = await import(`../../pocket-worlds/scenes/${id}.js`);
  return create({ THREE, paint: { material: () => new THREE.MeshStandardMaterial() }, art: () => Promise.resolve(null), kit });
}

// Which things show at one moment, for one camera position.
async function shown(id, moved, eye) {
  const made = await build(id);
  made.update({ time: 1, dt: 0, moved, camera: new THREE.Vector3(...eye) });
  const list = [];
  made.world.traverse((o) => {
    list.push(o.visible);
    if (!o.isInstancedMesh) return;
    list.push(o.count);
    const m = new THREE.Matrix4();
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); list.push(m.getMaxScaleOnAxis() > 0.01); }
  });
  return list;
}

for (const id of ['marina', 'temple']) {
  test(`nothing in the ${id} scene disappears because the camera moved to one side`, { timeout: 20000 }, async () => {
    for (const moved of [0, 9, 27, 45]) {
      const behind = await shown(id, moved, [0, 3, 5]);
      for (const x of [-6, 6]) expect(await shown(id, moved, [x, 3, 5]), `moved ${moved}, camera x ${x}`).toEqual(behind);
    }
  });
}

test('the marina side camera looks from the sea toward the shops', async () => {
  expect((await build('marina')).views.side.position[0]).toBeLessThan(0);
});

test('the temple camera stays between the shops', async () => {
  const made = await build('temple');
  expect(made.lane).toBeLessThanOrEqual(2.6);
  expect(Math.abs(viewOf('side', 0, made).position[0])).toBeLessThanOrEqual(made.lane);
});
