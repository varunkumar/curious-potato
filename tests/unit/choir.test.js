import { test, expect } from 'vitest';
import { createChoir, NOTES } from '../../jelly-choir/choir.js';

function setup() {
  const calls = [];
  const choir = createChoir({ width: 1440, height: 900, onSing: (i, f) => calls.push([i, f]) });
  const at = (i) => ({ ...choir.blobs[i].home });
  return { choir, calls, at };
}
const press = (id, { x, y }) => ({ id, x, y, prevX: x, prevY: y });
const slide = (id, from, to) => ({ id, x: to.x, y: to.y, prevX: from.x, prevY: from.y });
const sung = (calls) => calls.map(([i]) => i);

test('a tap sings that blob once', () => {
  const { choir, calls, at } = setup();
  choir.down(press(1, at(2)));
  choir.up(press(1, at(2)));
  expect(calls).toEqual([[2, NOTES[2]]]);
  expect(choir.blobs[2].mouth).toBe(1);
});

test('a fast swipe across the row sings all 7 in order', () => {
  const { choir, calls, at } = setup();
  let from = { x: at(0).x - choir.blobs[0].r - 5, y: at(0).y };
  choir.down(press(1, from));
  for (let i = 0; i < 7; i++) {
    choir.move(slide(1, from, at(i)));
    from = at(i);
  }
  expect(sung(calls)).toEqual([0, 1, 2, 3, 4, 5, 6]);
});

test('a swipe that jumps over a blob still sings it, once', () => {
  const { choir, calls, at } = setup();
  const left = { x: at(3).x - choir.blobs[3].r - 5, y: at(3).y };
  const right = { x: at(3).x + choir.blobs[3].r + 5, y: at(3).y };
  choir.down(press(1, left));
  choir.move(slide(1, left, right));
  expect(sung(calls)).toEqual([3]);
});

test('jitter inside a blob does not sing again, but a new entry does', () => {
  const { choir, calls, at } = setup();
  const away = { x: at(2).x, y: at(2).y - 400 };
  choir.down(press(1, away));
  choir.move(slide(1, away, at(2)));
  for (let i = 0; i < 20; i++) choir.move(slide(1, at(2), { x: at(2).x + (i % 2), y: at(2).y }));
  expect(sung(calls)).toEqual([2]);
  choir.move(slide(1, at(2), away));
  choir.move(slide(1, away, at(2)));
  expect(sung(calls)).toEqual([2, 2]);
});

test('two fingers hold two blobs', () => {
  const { choir, at } = setup();
  choir.down(press(1, at(0)));
  choir.down(press(2, at(1)));
  expect(choir.blobs[0].grabbed && choir.blobs[1].grabbed).toBe(true);
  choir.up(press(1, at(0)));
  expect(choir.blobs[0].grabbed).toBe(false);
  expect(choir.blobs[1].grabbed).toBe(true);
});

test('a second finger on a held blob cannot release it', () => {
  const { choir, at } = setup();
  choir.down(press(1, at(0)));
  choir.down(press(2, at(0)));
  choir.up(press(2, at(0)));
  expect(choir.blobs[0].grabbed).toBe(true);
});

test('resize during a drag leaves no blob stretched', () => {
  const { choir, at } = setup();
  choir.down(press(1, at(0)));
  choir.move(slide(1, at(0), { x: at(0).x, y: at(0).y + 60 }));
  choir.resize(390, 844);
  for (const b of choir.blobs) {
    expect(b.grabbed).toBe(false);
    expect([b.x, b.y]).toEqual([b.home.x, b.home.y]);
  }
  choir.move(slide(1, at(0), at(1)));
  expect(choir.blobs.every((b) => !b.grabbed)).toBe(true);
});

test('a grabbed blob does not jump to the finger', () => {
  const { choir, at } = setup();
  const edge = { x: at(0).x + choir.blobs[0].r * 0.8, y: at(0).y };
  choir.down(press(1, edge));
  choir.move(slide(1, edge, { x: edge.x + 2, y: edge.y }));
  expect(choir.blobs[0].x).toBeCloseTo(at(0).x + 2);
});
