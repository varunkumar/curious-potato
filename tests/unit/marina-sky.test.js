import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import * as THREE from 'three';
import * as kit from '../../pocket-worlds/kit.js';
import { knee } from '../../pocket-worlds/legs.js';
import { layout, moonOf, place } from '../../pocket-worlds/sky.js';

const marina = async () => {
  const { default: create } = await import('../../pocket-worlds/scenes/marina.js');
  return create({ THREE, paint: { material: (name) => Object.assign(new THREE.MeshStandardMaterial(), { name }) }, art: () => Promise.resolve(null), kit });
};

test('the sky art wraps around with no seam and no stretch', () => {
  const art = layout(768, 1280);
  expect(art.repeats % 2).toBe(0); // mirrored copies meet themselves
  const across = 768 / (360 / art.repeats), up = (1280 * art.horizon) / art.top; // picture pixels for each degree
  expect(across / up).toBeGreaterThan(0.8);
  expect(across / up).toBeLessThan(1.25);
  expect(layout(1024, 512).repeats).toBe(1);
});

test('a place in the sky has one point on the dome, ahead is -z', () => {
  expect(place(0, 0, 2048, 1024)).toEqual([512, 512]);
  expect(place(90, 90, 2048, 1024)).toEqual([1024, 0]);
  expect(moonOf('marina', 'night')).toMatchObject({ azimuth: expect.any(Number), elevation: expect.any(Number) });
  expect(moonOf('temple', 'day')).toBeNull();
});

test('the sky pictures have no moon or stars of their own', () => {
  const root = new URL('../../public/pocket-worlds/', import.meta.url);
  for (const scene of readdirSync(root)) {
    const file = new URL(`${scene}/sky-night.svg`, root);
    if (!existsSync(file)) continue;
    const body = readFileSync(file, 'utf8').replace(/<defs>.*?<\/defs>/s, '');
    for (const star of body.matchAll(/<(?:circle|ellipse)[^>]*fill="#fff"[^>]*>/g)) expect.fail(`${scene}: ${star[0]}`);
  }
});

test('a leg bends forward at the knee and keeps its two lengths', () => {
  const hip = [0.14, 1.1, 0.2], foot = [0.14, 0.42, 0];
  const k = knee(hip, foot, 0.42, 0.42);
  expect(Math.hypot(k[0] - hip[0], k[1] - hip[1], k[2] - hip[2])).toBeCloseTo(0.42);
  expect(Math.hypot(k[0] - foot[0], k[1] - foot[1], k[2] - foot[2])).toBeCloseTo(0.42);
  expect(k[2]).toBeLessThan(Math.min(hip[2], foot[2]));
});

test('the feet stay on the pedals while the crank turns', async () => {
  const made = await marina();
  const feet = ['foot-left', 'foot-right'].map((n) => made.rider.getObjectByName(n));
  const seen = [];
  for (const moved of [0, 1, 2, 3]) {
    made.update({ time: 1, dt: 0, moved, camera: new THREE.Vector3(0, 3, 5) });
    made.rider.rotation.set(0, 0, 0); made.rider.position.set(0, 0, 0);
    made.rider.updateMatrixWorld(true);
    const crank = made.rider.getObjectByName('crank');
    feet.forEach((foot, i) => {
      const s = i ? 1 : -1;
      const pedal = crank.localToWorld(new THREE.Vector3(s * 0.14, s * 0.17, 0));
      expect(foot.position.distanceTo(pedal)).toBeLessThan(0.06);
    });
    seen.push(feet[0].position.y);
  }
  expect(Math.max(...seen) - Math.min(...seen)).toBeGreaterThan(0.1);
});

test('the bicycle leaves a track behind, and it moves back with the sand', async () => {
  const made = await marina();
  const tracks = made.world.getObjectByName('tracks');
  const at = (moved) => {
    made.update({ time: 1, dt: 0, moved, camera: new THREE.Vector3(0, 3, 5) });
    const m = new THREE.Matrix4();
    tracks.getMatrixAt(10, m);
    return new THREE.Vector3().setFromMatrixPosition(m);
  };
  const a = at(1.0), b = at(1.04);
  expect(a.z).toBeGreaterThan(0.6); // behind the back wheel
  expect(b.z - a.z).toBeCloseTo(0.04);
});

test('the moon is dim enough to stay a clear disc with glow on', () => {
  const core = new THREE.Color(moonOf('temple', 'night').core);
  expect(0.2126 * core.r + 0.7152 * core.g + 0.0722 * core.b).toBeLessThan(0.75); // the bloom starts at 0.82
});

test('the front wheel starts one track, and the back wheel runs in it', async () => {
  const made = await marina();
  made.update({ time: 1, dt: 0, moved: 1, camera: new THREE.Vector3(0, 3, 5) });
  const tracks = made.world.getObjectByName('tracks'), m = new THREE.Matrix4();
  const marks = Array.from({ length: tracks.count }, (_, i) => { tracks.getMatrixAt(i, m); return new THREE.Vector3().setFromMatrixPosition(m); });
  const [front, back] = made.wheels.map((w) => w[1]);
  expect(Math.min(...marks.map((p) => p.z))).toBeGreaterThanOrEqual(front);
  expect(Math.min(...marks.map((p) => p.z))).toBeLessThan(front + 0.2); // it starts under the front wheel
  expect(marks.filter((p) => p.z < back).length).toBeGreaterThan(5); // it shows between the wheels
  expect(new Set(marks.map((p) => p.z.toFixed(2))).size).toBe(marks.length); // never two marks side by side
  expect(Math.max(...marks.map((p) => Math.abs(p.x)))).toBeLessThan(0.05);
});
