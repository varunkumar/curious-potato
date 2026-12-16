import { expect, test } from 'vitest';
import { connected, rotation } from '../../gear-garden/garden.js';

test('only a continuous path from the crank turns gears', () => {
  const gears = new Set([8, 4, 0, 1, 7, 6]);
  expect(connected(gears)).toEqual(new Set([8, 4, 0, 1]));
  gears.delete(4);
  expect(connected(gears)).toEqual(new Set([8]));
});

test('a loop turns with opposite directions at each contact', () => {
  for (const i of [4, 9]) {
    expect(rotation(i, 1) + rotation(8, 1)).toBeCloseTo(Math.PI / 12);
  }
  expect(rotation(5, 1)).toBe(rotation(8, 1));
});
