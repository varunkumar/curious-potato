import { expect, test } from 'vitest';
import { coverRect, wrapText } from '../../shared/share-card.js';
import { slugOf } from '../../shared/share.js';

test('coverRect fills the box with no empty edge', () => {
  // A wide source in a square box: keep the middle, full height.
  expect(coverRect(200, 100, 100, 100)).toEqual({ x: 50, y: 0, width: 100, height: 100 });
  // A tall source in a wide box: keep the middle, full width.
  expect(coverRect(100, 200, 200, 100)).toEqual({ x: 0, y: 75, width: 100, height: 50 });
  expect(coverRect(100, 100, 50, 50)).toEqual({ x: 0, y: 0, width: 100, height: 100 });
});

test('wrapText does not break a word', () => {
  expect(wrapText('one two three four', 9)).toEqual(['one two', 'three', 'four']);
  expect(wrapText('extraordinary', 5)).toEqual(['extraordinary']);
  expect(wrapText('', 5)).toEqual([]);
});

test('slugOf makes the file name', () => {
  expect(slugOf('Jelly Choir')).toBe('jelly-choir');
  expect(slugOf('StillWing')).toBe('stillwing');
});
