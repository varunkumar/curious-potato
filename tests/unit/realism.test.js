import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { expect, test } from 'vitest';
import { createHaze } from '../../pocket-worlds/haze.js';
import { LOOKS } from '../../pocket-worlds/layers.js';
import { createGate, limitsFor } from '../../pocket-worlds/pace.js';
import { createPaint } from '../../pocket-worlds/paint.js';
import { FINISH } from '../../pocket-worlds/pixel.js';
import { initialState } from '../../pocket-worlds/prompt.js';
import { SCENES } from '../../pocket-worlds/scenes/list.js';
import { kindOf, mapsFrom } from '../../pocket-worlds/surfaces.js';

test('only a phone gets a frame limit and a lower resolution', () => {
  expect(limitsFor(false)).toEqual({ fps: 0, ratio: 2 });
  expect(limitsFor(true)).toEqual({ fps: 30, ratio: 1.5 });
});

test('the gate draws 30 frames from a 60 Hz or 120 Hz screen', () => {
  for (const hz of [60, 120]) {
    const gate = createGate(30);
    let drawn = 0, time = 0;
    for (let i = 0; i < hz; i++) if (gate(1 / hz) > 0) drawn++;
    expect(drawn).toBeGreaterThanOrEqual(29);
    expect(drawn).toBeLessThanOrEqual(31);
    const free = createGate(0);
    expect(free(1 / hz)).toBe(1 / hz);
  }
});

test('a material name tells the kind of surface', () => {
  expect(['brick-wall', 'plaster2', 'gold', 'stone', 'road', 'door', 'awning1', 'lamp'].map(kindOf))
    .toEqual(['brick', 'plaster', 'metal', 'stone', 'road', 'wood', 'cloth', null]);
});

test('a flat picture gives a flat normal map, and a step tilts it', () => {
  const flat = new Uint8ClampedArray(8 * 8 * 4).fill(128);
  expect([...mapsFrom(flat, 8, 8).normal.slice(0, 4)]).toEqual([128, 128, 255, 255]);
  const step = flat.slice();
  for (let i = 0; i < step.length; i += 4) if ((i / 4) % 8 >= 4) step.fill(255, i, i + 3);
  expect(mapsFrom(step, 8, 8).normal[(8 * 3 + 3) * 4]).toBeLessThan(128);
});

test('PBR gives normal, roughness and metalness maps, and only when it is on', () => {
  const paint = createPaint(() => Promise.resolve(null));
  const brick = paint.material('brick', { color: 0x994433 });
  const gold = paint.material('gold', { color: 0xddaa33, shine: 0.7 });
  paint.set({ painted: true });
  expect(brick.normalMap).toBe(null);
  paint.set({ painted: true, pbr: true });
  expect(brick.normalMap).not.toBe(null);
  expect(brick.roughnessMap).not.toBe(null);
  expect(gold.metalnessMap).not.toBe(null);
  expect(gold.metalness).toBeGreaterThan(0.5);
  expect(brick.metalness).toBe(0);
  paint.dispose();
});

test('cinematic has the PBR, haze and grade layers, and the page starts with PBR and grade', () => {
  expect(LOOKS[0].layers.map((l) => l.id)).toEqual(expect.arrayContaining(['pbr', 'haze', 'grade']));
  expect(initialState().on).toEqual(expect.arrayContaining(['pbr', 'grade']));
});

test('each scene has its own shadow and highlight colors', () => {
  for (const { id, grade } of SCENES) {
    expect(grade.shadow, id).toHaveLength(3);
    expect(grade.light, id).toHaveLength(3);
  }
  expect(Object.keys(FINISH.uniforms)).toEqual(expect.arrayContaining(['grade', 'shadowTint', 'lightTint']));
});

test('haze sits on the lamps of a scene and follows them', () => {
  const world = new THREE.Group();
  const lamp = new THREE.MeshStandardMaterial();
  lamp.userData = { glow: 2, color: 0xfff2b8 };
  const post = new THREE.Mesh(new THREE.SphereGeometry(0.1), lamp);
  post.position.set(2, 3, 0);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(8, 4, 1), new THREE.MeshStandardMaterial());
  world.add(post, wall);
  world.updateMatrixWorld();
  const haze = createHaze([world]);
  expect(haze.count).toBe(1);
  haze.update();
  const at = new THREE.Matrix4();
  haze.mesh.getMatrixAt(0, at);
  expect(new THREE.Vector3().setFromMatrixPosition(at).toArray()).toEqual([2, 3, 0]);
  post.position.z = 5;
  world.updateMatrixWorld();
  haze.update();
  haze.mesh.getMatrixAt(0, at);
  expect(at.elements[14]).toBe(5);
});

test('the skill names the maps, the instancing, the grade colors and the layer order', () => {
  const text = readFileSync('skills/render-styles/references/cinematic.md', 'utf8');
  for (const words of ['color, roughness, metalness and normal maps', 'instanced', 'shadows and highlights', 'One prompt for each layer']) expect(text).toContain(words);
});
