import { test, expect } from 'vitest';
import { createSpud } from '../../shared/spud.js';

// Accepts every call and property, and records each call to translate().
function stubContext() {
  const calls = [];
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({}, {
    get: (target, key) => {
      if (key === 'calls') return calls;
      if (key in target) return target[key];
      return (...args) => { if (key === 'translate') calls.push(args); return gradient; };
    },
  });
  return ctx;
}
const at = { x: 0, y: 0, r: 50 };
const run = (spud, seconds, each) => {
  for (let t = 0; t < seconds; t += 0.016) { spud.update(0.016); each?.(); }
};

test('eyes stay in range and follow the pointer', () => {
  const s = createSpud();
  s.lookAt(10000, 0);
  s.draw(stubContext(), at);
  expect(s.state.eyeX).toBeGreaterThan(0.9);
  expect(s.state.eyeX).toBeLessThanOrEqual(1);
  s.lookAt(0, -10000);
  s.draw(stubContext(), at);
  expect(s.state.eyeY).toBeLessThan(-0.9);
});

test('blinks within 6 seconds and opens again', () => {
  const s = createSpud();
  let closed = false;
  let opened = false;
  run(s, 6, () => {
    if (s.state.blink > 0.9) closed = true;
    if (closed && s.state.blink === 0) opened = true;
  });
  expect(closed).toBe(true);
  expect(opened).toBe(true);
});

test('a reaction fades out', () => {
  const s = createSpud();
  s.react();
  expect(s.state.bounce).toBeGreaterThan(0);
  run(s, 2);
  expect(Math.abs(s.state.bounce)).toBeLessThan(0.01);
});

test('calm Spud does not bob while idle', () => {
  const positions = (calm) => {
    const s = createSpud({ calm });
    const ctx = stubContext();
    s.draw(ctx, at);
    const first = JSON.stringify(ctx.calls);
    ctx.calls.length = 0;
    run(s, 0.7);
    s.draw(ctx, at);
    return [first, JSON.stringify(ctx.calls)];
  };
  const [a, b] = positions(true);
  expect(a).toBe(b);
  const [c, d] = positions(false);
  expect(c).not.toBe(d);
});

test('the happy mouth is outlined as a closed shape', () => {
  const names = [];
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({}, {
    get: (target, key) => (key in target ? target[key] : () => { names.push(key); return gradient; }),
  });
  const s = createSpud({ calm: true });
  s.react();
  s.update(0.001);
  s.draw(ctx, at);
  expect(names.slice(names.lastIndexOf('quadraticCurveTo') + 1)).toEqual(
    expect.arrayContaining(['closePath', 'stroke', 'fill']),
  );
  expect(names.lastIndexOf('closePath')).toBeLessThan(names.lastIndexOf('stroke'));
});

// Records the name and arguments of every canvas call.
function recordingContext() {
  const calls = [];
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({}, {
    get: (target, key) => (key in target ? target[key] : (...args) => { calls.push([key, ...args]); return gradient; }),
  });
  const named = (name) => calls.filter(([key]) => key === name);
  return { ctx, named };
}

test('draws the 3D picture of the current pose when there is one', () => {
  const picture = {};
  const poses = [];
  const s = createSpud({ calm: true, body: { render: (pose, side) => { poses.push({ ...pose, side }); return picture; } } });
  s.lookAt(10000, 0);
  s.react();
  s.update(0.001);
  const { ctx, named } = recordingContext();
  s.draw(ctx, at);

  const pose = poses.at(-1);
  expect(pose.eyeX).toBeGreaterThan(0.9);
  expect(pose.happy).toBeGreaterThan(0.9);
  const [, image, left, top, width, height] = named('drawImage')[0];
  expect(image).toBe(picture);
  expect(width).toBe(pose.side);
  expect(height).toBe(width);
  expect(left).toBeCloseTo(-width / 2);
  // The square is wider than Spud, and sits a little high to make room for the leaf.
  expect(width).toBeGreaterThan(at.r * 2.5);
  expect(top).toBeLessThan(-height / 2);
  expect(named('bezierCurveTo')).toHaveLength(0);
});

test('draws the flat Spud when the 3D picture is not available', () => {
  const s = createSpud({ body: { render: () => null } });
  const { ctx, named } = recordingContext();
  s.draw(ctx, at);
  expect(named('bezierCurveTo').length).toBeGreaterThan(0);
  expect(named('drawImage')).toHaveLength(0);
});

test('a Spud that faces away shows his back, turns round for a touch, and turns back', () => {
  const s = createSpud({ away: true });
  expect(s.state.away).toBe(1);
  s.react();
  run(s, 0.8);
  expect(s.state.away).toBeLessThan(0.2);
  run(s, 5);
  expect(s.state.away).toBeGreaterThan(0.95);
});

test('a Spud that does not face away never turns his back', () => {
  const s = createSpud();
  run(s, 3);
  expect(s.state.away).toBe(0);
});
