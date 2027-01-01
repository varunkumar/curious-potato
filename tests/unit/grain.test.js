import { expect, test } from 'vitest';
import * as THREE from 'three';
import { grainOf } from '../../pocket-worlds/grain.js';
import { dimOwnLamps } from '../../pocket-worlds/effects.js';

test('each sheet has its own grain, the same on each visit', () => {
  const sheets = ['road', 'wall', 'awning', 'sky', 'plaster1', 'leaf'].map((name) => grainOf(name));
  expect(new Set(sheets.map((g) => JSON.stringify(g))).size).toBe(sheets.length);
  expect(grainOf('road')).toEqual(grainOf('road'));
  for (const { cell, strength, stretch } of sheets) {
    expect(cell).toBeGreaterThanOrEqual(1.5);
    expect(cell).toBeLessThanOrEqual(4);
    expect(strength).toBeGreaterThanOrEqual(0.06);
    expect(strength).toBeLessThanOrEqual(0.24);
    expect(stretch).toBeGreaterThanOrEqual(1);
  }
});

test('the lamps on the ride are dimmer than street lamps, so the ride stays in view', () => {
  const lamp = (glow) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1), new THREE.MeshStandardMaterial()); m.material.userData = { glow }; return m; };
  const rider = new THREE.Group();
  const own = lamp(2.4), sign = lamp(0.5);
  rider.add(own, sign);
  dimOwnLamps(rider);
  expect(own.material.userData.glow).toBe(0.9);
  expect(sign.material.userData.glow).toBe(0.5);
});

test('glow starts soft', async () => {
  const { TUNE } = await import('../../pocket-worlds/tune.js');
  expect(TUNE.glow).toBe(0.45);
});
