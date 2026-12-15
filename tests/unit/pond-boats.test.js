import { test, expect } from 'vitest';
import { createRipples } from '../../paper-pond/ripples.js';
import { BOATS, createBoats, LILIES, LILY_NOTES } from '../../paper-pond/boats.js';
import { SCALE } from '../../shared/sound.js';

const W = 400;
const H = 800;
const make = (options = {}) => {
  const ripples = createRipples({ size: 64 });
  const pond = createBoats({ width: W, height: H, ripples, calm: true, ...options });
  const run = (seconds) => {
    const events = [];
    for (let i = 0; i < seconds * 60; i++) { ripples.step(1 / 60); events.push(...pond.step(1 / 60)); }
    return events;
  };
  return { ripples, pond, run };
};
// Put every boat in a bottom corner, away from the lilies.
const park = (pond) => pond.boats.forEach((b, i) => { b.x = i % 2 ? W - b.r : b.r; b.y = H - b.r; b.vx = 0; b.vy = 0; });

test('the pond starts with 3 boats, 5 lilies and one Spud', () => {
  const { pond } = make();
  expect(pond.boats).toHaveLength(BOATS);
  expect(pond.lilies).toHaveLength(LILIES);
  expect(pond.boats.filter((b) => b.spud)).toHaveLength(1);
  expect(pond.lilies.map((l) => l.note)).toEqual(LILY_NOTES);
  expect(LILY_NOTES).toEqual([0, 1, 2, 4, 5].map((i) => SCALE[i]));
});

test('a ripple pushes a boat away from the peak', () => {
  const { ripples, pond, run } = make();
  const boat = pond.boats[0];
  boat.x = W / 2 + 40;
  boat.y = H / 2;
  ripples.drop(0.5, 0.5, 2);
  run(2);
  expect(boat.x).toBeGreaterThan(W / 2 + 45);
});

test('a still pond leaves a boat slow', () => {
  const { pond, run } = make({ calm: false });
  run(10);
  for (const b of pond.boats) expect(Math.hypot(b.vx, b.vy)).toBeLessThan(8);
});

test('a boat bounces off the edge', () => {
  const { pond, run } = make();
  pond.boats[0].vx = 2000;
  pond.boats[0].vy = -2000;
  for (let i = 0; i < 5 * 60; i++) {
    run(1 / 60);
    for (const b of pond.boats) {
      expect(b.x).toBeGreaterThanOrEqual(b.r);
      expect(b.x).toBeLessThanOrEqual(W - b.r);
      expect(b.y).toBeGreaterThanOrEqual(b.r);
      expect(b.y).toBeLessThanOrEqual(H - b.r);
    }
  }
});

test('a boat that touches a lily rings it once, and rings no more while it rests there', () => {
  const { pond, run } = make();
  const lily = pond.lilies[0];
  park(pond);
  pond.boats[0].x = lily.x;
  pond.boats[0].y = lily.y;
  const first = run(0.1);
  expect(first).toHaveLength(1);
  expect(first[0].lily).toBe(lily);
  expect(first[0].boat).toBe(pond.boats[0]);
  expect(run(6)).toHaveLength(0);
});

test('a boat that leaves a lily and comes back rings it again, but not before 1.5 s', () => {
  const { pond, run } = make();
  const lily = pond.lilies[0];
  const boat = pond.boats[0];
  park(pond);
  boat.x = lily.x; boat.y = lily.y;
  expect(run(0.1)).toHaveLength(1);
  boat.x = lily.ax + 200; boat.y = lily.ay; boat.vx = boat.vy = 0;
  run(0.1);
  boat.x = lily.x; boat.y = lily.y;
  expect(run(0.1)).toHaveLength(0); // back too soon
  boat.x = lily.ax + 200; boat.vx = boat.vy = 0;
  run(1.5);
  boat.x = lily.x; boat.y = lily.y;
  expect(run(0.1)).toHaveLength(1);
});

test('a lily opens for a ripple and closes when the water is still', () => {
  const { ripples, pond, run } = make();
  park(pond);
  const lily = pond.lilies[1];
  expect(lily.open).toBe(0);
  ripples.drop(lily.x / W, lily.y / H, 2);
  run(0.5);
  expect(lily.open).toBeGreaterThan(0.8);
  run(8);
  expect(lily.open).toBeLessThan(0.1);
});

test('calm stops the drift but ripples still push', () => {
  const calm = make();
  const before = calm.pond.boats.map((b) => [b.x, b.y]);
  calm.run(5);
  expect(calm.pond.boats.map((b) => [b.x, b.y])).toEqual(before);
  const boat = calm.pond.boats[0];
  boat.x = W / 2 + 40;
  boat.y = H / 2;
  calm.ripples.drop(0.5, 0.5, 2);
  calm.run(2);
  expect(boat.x).toBeGreaterThan(W / 2 + 45);
});

test('a resize keeps relative places', () => {
  const { pond } = make();
  const shares = pond.boats.map((b) => [b.x / W, b.y / H]);
  pond.resize(300, 500);
  pond.boats.forEach((b, i) => {
    expect(b.x / 300).toBeCloseTo(shares[i][0], 5);
    expect(b.y / 500).toBeCloseTo(shares[i][1], 5);
  });
});

test('a long dt keeps every boat on the pond and finite', () => {
  const { ripples, pond } = make({ calm: false });
  ripples.drop(0.5, 0.5, 2);
  pond.boats[0].vx = 5000;
  pond.step(5);
  for (const b of pond.boats) {
    expect(Number.isFinite(b.x) && Number.isFinite(b.y)).toBe(true);
    expect(b.x).toBeGreaterThanOrEqual(b.r);
    expect(b.x).toBeLessThanOrEqual(W - b.r);
  }
});

test('a boat comes to rest after a push', () => {
  const { ripples, pond, run } = make();
  pond.boats[0].x = W / 2 + 40;
  pond.boats[0].y = H / 2;
  ripples.drop(0.5, 0.5, 2);
  run(30);
  for (const b of pond.boats) expect([b.vx, b.vy]).toEqual([0, 0]);
});

test('two boats that meet do not stay on top of each other', () => {
  const { pond, run } = make();
  park(pond);
  const [a, b] = pond.boats;
  a.x = 200; a.y = 700; b.x = 205; b.y = 700; a.vx = b.vx = a.vy = b.vy = 0;
  run(0.5);
  expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual((a.r + b.r) * 0.95);
});

test('a boat that runs into another one gives it some of its speed', () => {
  const { pond, run } = make();
  park(pond);
  const [a, b] = pond.boats;
  a.x = 150; a.y = 700; b.x = 150 + a.r + b.r + 2; b.y = 700; a.vx = 80; b.vx = 0; a.vy = b.vy = 0;
  run(0.3);
  expect(b.vx).toBeGreaterThan(5);
  expect(a.vx).toBeLessThan(80);
});

test('a boat nudges the pad it touches, and the pad floats back', () => {
  const { pond, run } = make();
  park(pond);
  const lily = pond.lilies[4];
  const home = { x: lily.x, y: lily.y };
  const boat = pond.boats[0];
  boat.x = lily.x - lily.r; boat.y = lily.y; boat.vx = 40; boat.vy = 0;
  run(0.4);
  const moved = Math.hypot(lily.x - home.x, lily.y - home.y);
  expect(moved).toBeGreaterThan(1);
  expect(moved).toBeLessThan(lily.r * 2);
  boat.x = boat.r; boat.y = H - boat.r; boat.vx = boat.vy = 0;
  run(8);
  expect(Math.hypot(lily.x - home.x, lily.y - home.y)).toBeLessThan(moved * 0.2);
});
