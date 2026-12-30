import { expect, test } from 'vitest';
import { viewKey } from '../../shared/spud-3d.js';

const pose = { eyeX: 0, eyeY: 0, blink: 0, happy: 0, away: 0 };

test('the redraw key changes with the view angle', () => {
  expect(viewKey({ ...pose, yaw: 0.2 }, 100)).not.toBe(viewKey(pose, 100));
  expect(viewKey({ ...pose, pitch: 0.2 }, 100)).not.toBe(viewKey(pose, 100));
});

test('a very small turn does not redraw', () => {
  expect(viewKey({ ...pose, yaw: 0.01 }, 100)).toBe(viewKey(pose, 100));
});

test('missing view inputs equal the defaults', () => {
  const full = { ...pose, yaw: 0, pitch: 0, light: [1, 0.93, 0.82], rim: 0, floor: 1 };
  expect(viewKey(pose, 100)).toBe(viewKey(full, 100));
});

test('light, edge light and floor shadow redraw', () => {
  for (const change of [{ light: [0, 1, 1] }, { rim: 0.5 }, { floor: 0 }]) {
    expect(viewKey({ ...pose, ...change }, 100)).not.toBe(viewKey(pose, 100));
  }
});
