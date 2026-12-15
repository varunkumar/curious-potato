import { test, expect } from 'vitest';
import { PALETTES, pickMood } from '../../paper-pond/palette.js';

test('a url can ask for sunrise or sunset', () => {
  expect(pickMood('?sun=rise')).toBe('rise');
  expect(pickMood('?sun=set')).toBe('set');
});

test('with no valid request the mood is random', () => {
  expect(pickMood('', () => 0.1)).toBe('rise');
  expect(pickMood('?sun=noon', () => 0.9)).toBe('set');
});

test('both moods have every color', () => {
  for (const p of Object.values(PALETTES)) {
    for (const key of ['zenith', 'mid', 'horizon', 'sun', 'deep', 'shallow']) expect(p[key]).toHaveLength(3);
    expect(p.flat).toHaveLength(2);
  }
});
