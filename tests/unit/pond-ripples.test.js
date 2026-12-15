import { test, expect } from 'vitest';
import { createRipples, MAX_DROPS } from '../../paper-pond/ripples.js';

const pond = () => createRipples({ size: 64 });
const run = (r, seconds) => { for (let i = 0; i < seconds * 60; i++) r.step(1 / 60); };

test('a drop makes a wave that spreads', () => {
  const r = pond();
  r.drop(0.5, 0.5, 1);
  run(r, 1);
  expect(r.at(0.5, 0.5)).not.toBe(0);
  expect(r.at(0.7, 0.5)).not.toBe(0);
});

test('a wave fades', () => {
  const r = pond();
  r.drop(0.5, 0.5, 1);
  run(r, 0.2);
  const early = r.energy();
  run(r, 20);
  expect(r.energy()).toBeLessThan(early * 0.01);
});

test('a wave stays bounded', () => {
  const r = pond();
  for (let i = 0; i < 200; i++) {
    r.drop((i * 0.37) % 1, (i * 0.61) % 1, 1);
    run(r, 0.05);
  }
  for (const h of r.height) {
    expect(Number.isFinite(h)).toBe(true);
    expect(Math.abs(h)).toBeLessThanOrEqual(4);
  }
});

test('a zero-length wake leaves no NaN', () => {
  const r = pond();
  r.wake(0.3, 0.3, 0.3, 0.3, 1);
  run(r, 1);
  expect(r.height.every(Number.isFinite)).toBe(true);
});

test('the 25th drop fades the older ripples', () => {
  const spot = (i) => [((i % 5) + 0.5) / 5, (Math.floor(i / 5) + 0.5) / 5];
  const one = pond();
  one.drop(...spot(0), 1);
  const unit = one.energy();
  const r = pond();
  for (let i = 0; i < MAX_DROPS; i++) r.drop(...spot(i), 1);
  const before = r.energy();
  r.drop(...spot(MAX_DROPS), 1);
  expect(r.energy()).toBeLessThan(before + unit * 0.99);
});

test('a drop outside the pond is ignored', () => {
  const r = pond();
  r.drop(-0.1, 0.5, 1);
  r.drop(0.5, 1.2, 1);
  expect(r.energy()).toBe(0);
});

test('a long dt is capped', () => {
  const a = pond();
  const b = pond();
  a.drop(0.5, 0.5, 1);
  b.drop(0.5, 0.5, 1);
  a.step(5);
  for (let i = 0; i < 6; i++) b.step(1 / 60);
  expect(Array.from(a.height)).toEqual(Array.from(b.height));
});

test('the slope points downhill', () => {
  const r = pond();
  r.drop(0.5, 0.5, 1);
  r.step(1 / 60);
  const peak = r.at(0.5, 0.5);
  expect(peak).toBeGreaterThan(0);
  expect(r.slope(0.56, 0.5).x).toBeGreaterThan(0);
  expect(r.slope(0.44, 0.5).x).toBeLessThan(0);
});

test('a quiet pond is exactly still', () => {
  const r = pond();
  r.drop(0.5, 0.5, 1);
  run(r, 30);
  expect(r.energy()).toBe(0);
});
