import { test, expect } from 'vitest';
import { pack, STRIDE } from '../../marble-rain/gl.js';

const rows = (data) => Array.from({ length: data.length / STRIDE }, (_, i) => [...data.slice(i * STRIDE, (i + 1) * STRIDE)]);

test('each part of a line is one rod, and the stripes go on across the joints', () => {
  const data = pack({ lines: [{ points: [{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 30, y: 40 }], color: '#ff0000', ring: 0, shake: 2 }], marbles: [] });
  const [first, second] = rows(data);
  expect(first.slice(0, 4)).toEqual([0, 2, 30, 2]); // the shake moves the rod down
  expect(first.slice(5, 8)).toEqual([1, 0, 0]);
  expect(second[9]).toBe(30);
});

test('a marble is one ball with no length, and it comes after the lines', () => {
  const data = pack({
    lines: [{ points: [{ x: 0, y: 0 }, { x: 9, y: 0 }], color: '#000000' }],
    marbles: [{ x: 50, y: 60, r: 10, color: '#00ff00', age: 1, angle: 2.5 }],
  });
  const ball = rows(data)[1];
  expect(ball.slice(0, 8)).toEqual([50, 60, 50, 60, 10, 0, 1, 0]);
  expect(ball.slice(8)).toEqual([1, 2.5, 0, 1]); // kind, roll angle, glow, opacity
});
