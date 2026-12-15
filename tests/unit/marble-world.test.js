import { test, expect } from 'vitest';
import { createWorld, HALF, MARBLE_LIFE, MAX_LINES, MAX_MARBLES } from '../../marble-rain/world.js';

const world = (options) => createWorld({ width: 400, height: 800, ...options });
const run = (w, seconds) => {
  const hits = [];
  for (let i = 0; i < seconds * 60; i++) hits.push(...w.step(1 / 60));
  return hits;
};
const flat = (y = 500, from = 50, to = 350) => [{ x: from, y }, { x: to, y }];

test('a marble falls, and goes when it leaves the screen', () => {
  const w = world();
  w.drop(200, 100);
  run(w, 0.3);
  expect(w.marbles[0].y).toBeGreaterThan(140);
  run(w, 3);
  expect(w.marbles).toHaveLength(0);
});

test('a marble rings a line, bounces, comes to rest and stops ringing', () => {
  const w = world();
  const line = w.addLine(flat());
  w.drop(200, 100);
  const hits = run(w, 4);
  expect(hits[0].line).toBe(line);
  expect(hits.length).toBeGreaterThan(1);
  expect(w.marbles[0].y).toBeCloseTo(500 - w.marbles[0].r - HALF, 0);
  expect(run(w, 2)).toEqual([]);
});

test('a marble rolls down a slope without ringing on each step', () => {
  const w = world();
  w.addLine([{ x: 20, y: 300 }, { x: 380, y: 420 }]);
  w.drop(60, 296);
  const hits = run(w, 1.2);
  expect(hits.length).toBeLessThanOrEqual(1);
  expect(w.marbles[0].x).toBeGreaterThan(150);
});

test('a fast marble does not pass through a line', () => {
  const w = world();
  w.addLine(flat(700));
  w.drop(200, 100, 0, 5000);
  run(w, 3);
  expect(w.marbles[0].y).toBeLessThan(700);
});

test('two marbles do not overlap', () => {
  const w = world();
  w.addLine(flat());
  w.drop(200, 400);
  w.drop(201, 300);
  run(w, 1);
  const [a, b] = w.marbles;
  expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r - 1);
});

test('a long line has a lower note than a short line', () => {
  const w = world();
  const long = w.addLine(flat(500, 20, 380));
  const short = w.addLine(flat(600, 200, 240));
  expect(long.note).toBeLessThan(short.note);
  expect(long.note).toBeGreaterThanOrEqual(0);
  expect(short.note).toBeLessThanOrEqual(6);
});

test('a line needs two points and a small length', () => {
  const w = world();
  expect(w.addLine([{ x: 10, y: 10 }])).toBeNull();
  expect(w.addLine([{ x: 10, y: 10 }, { x: 14, y: 10 }])).toBeNull();
  expect(w.lines).toHaveLength(0);
});

test('lineAt finds a line near a point, and remove takes it away', () => {
  const w = world();
  const line = w.addLine(flat());
  expect(w.lineAt(200, 510)).toBe(line);
  expect(w.lineAt(200, 560)).toBeNull();
  w.removeLine(line);
  expect(w.lines).toHaveLength(0);
});

test('the oldest marble and the oldest line go first', () => {
  const w = world();
  for (let i = 0; i <= MAX_MARBLES; i++) w.drop(i, 10);
  expect(w.marbles).toHaveLength(MAX_MARBLES);
  expect(w.marbles[0].x).toBe(1);
  for (let i = 0; i <= MAX_LINES; i++) w.addLine(flat(i + 100));
  expect(w.lines).toHaveLength(MAX_LINES);
  expect(w.lines[0].points[0].y).toBe(101);
});

test('a resting marble goes after its life ends', () => {
  const w = world();
  w.addLine(flat());
  w.drop(200, 400);
  run(w, MARBLE_LIFE + 0.5);
  expect(w.marbles).toHaveLength(0);
});

test('a resize keeps the relative places, and clear empties the world', () => {
  const w = world();
  w.addLine(flat(400, 100, 300));
  w.drop(200, 200);
  w.resize(800, 400);
  expect(w.lines[0].points).toEqual([{ x: 200, y: 200 }, { x: 600, y: 200 }]);
  expect(w.marbles[0]).toMatchObject({ x: 400, y: 100 });
  w.clear();
  expect([w.lines.length, w.marbles.length]).toEqual([0, 0]);
});

test('a marble that falls into the basket is caught, and no other marble', () => {
  const w = world();
  const basket = { left: 150, right: 250, top: 740, bottom: 820 };
  const inside = w.drop(200, 700);
  w.drop(60, 700);
  const caught = [];
  for (let i = 0; i < 60; i++) {
    w.step(1 / 60);
    caught.push(...w.catchInto(basket));
  }
  expect(caught).toEqual([inside]);
});

test('a marble that goes up through the basket is not caught', () => {
  const w = world();
  w.drop(200, 760, 0, -600);
  w.step(1 / 60);
  expect(w.catchInto({ left: 150, right: 250, top: 740, bottom: 820 })).toEqual([]);
});

test('a marble turns as it rolls down a slope, to the right and to the left', () => {
  for (const [from, to, sign] of [[60, 340, 1], [340, 60, -1]]) {
    const w = world();
    w.addLine([{ x: from, y: 300 }, { x: to, y: 420 }]);
    const marble = w.drop(from + (to - from) * 0.1, 200);
    run(w, 1.2);
    expect(Math.sign(marble.angle)).toBe(sign);
    expect(Math.abs(marble.angle)).toBeGreaterThan(1);
  }
});

test('a marble that falls with no contact does not turn', () => {
  const w = world();
  const marble = w.drop(200, 100);
  run(w, 0.3);
  expect(marble.angle).toBe(0);
});

test('the turn of a rolling marble is smooth: its spin does not jump from one frame to the next', () => {
  const w = world();
  w.addLine([{ x: 60, y: 300 }, { x: 340, y: 420 }]);
  const marble = w.drop(88, 200);
  let last = 0;
  let worst = 0;
  for (let i = 0; i < 100; i++) {
    w.step(1 / 60);
    worst = Math.max(worst, Math.abs(marble.spin - last));
    last = marble.spin;
  }
  expect(worst).toBeLessThan(4); // a jump to the speed of the roll would be about 13
});

test('a letter turns with its marble, slowly, and is upright again when the marble rests', () => {
  const w = world();
  w.addLine([{ x: 60, y: 300 }, { x: 340, y: 420 }]);
  const marble = w.drop(88, 200);
  let last = 0;
  let fastest = 0;
  let turned = 0;
  for (let i = 0; i < 150; i++) {
    w.step(1 / 60);
    fastest = Math.max(fastest, Math.abs(marble.tilt - last) * 60);
    turned = Math.max(turned, Math.abs(marble.tilt));
    last = marble.tilt;
  }
  expect(turned).toBeGreaterThan(0.5);
  expect(fastest).toBeLessThan(2.2);
  const rest = world();
  rest.addLine(flat());
  const still = rest.drop(200, 400);
  still.tilt = 2.5;
  run(rest, 3);
  expect(Math.abs(Math.sin(still.tilt / 2))).toBeLessThan(0.05);
});
