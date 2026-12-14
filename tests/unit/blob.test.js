import { test, expect } from 'vitest';
import { createBlob, pokeBlob, dragBlob, releaseBlob, stepBlob } from '../../jelly-choir/blob.js';

const make = (options) => createBlob({ x: 100, y: 100, r: 50 }, options);
const peak = (values) => Math.max(...values.map(Math.abs));
const run = (b, seconds) => { for (let i = 0; i < seconds * 60; i++) stepBlob(b, 1 / 60); };

test('a poke wobbles then settles within 3 s', () => {
  const b = make();
  pokeBlob(b, 150, 100);
  expect(b.mouth).toBe(1);
  expect(peak(b.offsets)).toBeGreaterThan(1);
  expect(b.offsets[0]).toBeLessThan(b.offsets[8]);
  run(b, 3);
  expect(peak(b.offsets)).toBeLessThan(0.5);
  expect(b.mouth).toBe(0);
});

test('calm halves the poke', () => {
  const [a, b] = [make(), make({ calm: true })];
  pokeBlob(a, 150, 100);
  pokeBlob(b, 150, 100);
  expect(peak(b.offsets)).toBeCloseTo(peak(a.offsets) / 2);
});

test('a dragged blob is limited, and goes home when released', () => {
  const b = make();
  dragBlob(b, 1000, 100);
  expect(b.grabbed).toBe(true);
  expect(Math.hypot(b.x - 100, b.y - 100)).toBeCloseTo(75);
  releaseBlob(b);
  run(b, 3);
  expect(b.grabbed).toBe(false);
  expect(Math.hypot(b.x - 100, b.y - 100)).toBeLessThan(1);
});

test('a long frame stays finite', () => {
  const b = make();
  pokeBlob(b, 150, 100);
  for (let i = 0; i < 100; i++) stepBlob(b, 10);
  expect(b.offsets.every((o) => Number.isFinite(o) && Math.abs(o) <= 25)).toBe(true);
});
