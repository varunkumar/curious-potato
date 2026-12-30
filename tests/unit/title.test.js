import { expect, test } from 'vitest';
import * as THREE from 'three';
import * as kit from '../../pocket-worlds/kit.js';
import { SCENES } from '../../pocket-worlds/scenes/list.js';
import { voxels } from '../../pocket-worlds/title.js';
import { LOOKS } from '../../pocket-worlds/layers.js';
import { WET } from '../../pocket-worlds/wet.js';

test('the title is built of cubes, one group for each word', () => {
  const made = voxels('POCKET WORLDS');
  expect(made.cubes.length).toBeGreaterThan(80);
  expect(new Set(made.cubes.map((c) => c.word))).toEqual(new Set([0, 1]));
  expect(made.columns).toBeLessThanOrEqual(56); // it must fit a phone header
});

test('the Layers folder of the cinematic style has more than textures and wet ground', () => {
  const ids = LOOKS.find((l) => l.id === 'cinematic').layers.filter((l) => !['light', 'motion'].includes(l.group)).map((l) => l.id);
  expect(ids).toEqual(expect.arrayContaining(['textures', 'wet', 'focus', 'warm', 'grain']));
});

test('a wet surface is darker than a dry one', () => {
  expect(WET.fragmentShader).toContain('darken');
});

test('only paved scenes offer a wet ground', async () => {
  const paved = [];
  for (const { id } of SCENES) {
    const { default: create } = await import(`../../pocket-worlds/scenes/${id}.js`);
    const made = create({ THREE, paint: { material: () => new THREE.MeshStandardMaterial() }, art: () => Promise.resolve(null), kit });
    if (made.ground?.paved) paved.push(id);
  }
  expect(paved.sort()).toEqual(['hill', 'market', 'street', 'temple']);
}, 20000);
