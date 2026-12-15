import { readFileSync } from 'node:fs';
import { test, expect } from 'vitest';
import { countShort, createBag, createRound, parseWords, READY, stars } from '../../marble-rain/words.js';

const list = parseWords(readFileSync(new URL('../../marble-rain/words.txt', import.meta.url), 'utf8'));

// A small random source that gives the same numbers each time.
const seeded = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

test('the word list has words of 3 to 7 letters', () => {
  expect(list.length).toBeGreaterThan(50_000);
  expect(list.every((word) => /^[a-z]{3,7}$/.test(word))).toBe(true);
});

test('any 8 letters in a row from the bag give many words of 3 and 4 letters', () => {
  let least = Infinity;
  for (let seed = 1; seed <= 20; seed++) {
    const bag = createBag(seeded(seed * 7919));
    const letters = Array.from({ length: 60 }, bag);
    for (let i = 0; i + 8 <= letters.length; i++) {
      least = Math.min(least, countShort(list, new Set(letters.slice(i, i + 8))));
    }
  }
  expect(least).toBeGreaterThanOrEqual(READY * 2);
});

test('countShort counts only words of 3 and 4 letters, and a letter can repeat', () => {
  expect(countShort(['tat', 'tart', 'start', 'cat'], new Set('art'))).toBe(2);
});

test('a longer word and a rare letter give more stars, up to 5', () => {
  expect(['cat', 'cart', 'crate', 'jab', 'quizzes'].map((word) => stars(word))).toEqual([1, 2, 3, 2, 5]);
});

test('a round takes each good word once, until the time ends', () => {
  const round = createRound({ words: new Set(['tea', 'tree', 'ten']), letters: new Set('ter'), seconds: 60, now: 1000 });
  expect(round.add('tree', 2000)).toEqual({ ok: true, stars: 2 });
  expect(round.add('tree', 3000)).toEqual({ ok: false, reason: 'repeat' });
  expect(round.add('te', 3000)).toEqual({ ok: false, reason: 'short' });
  expect(round.add('ten', 3000)).toEqual({ ok: false, reason: 'letters' });
  expect(round.add('rrr', 3000)).toEqual({ ok: false, reason: 'unknown' });
  expect(round.left(31_000)).toBe(30);
  expect(round.add('tee', 61_000)).toEqual({ ok: false, reason: 'over' });
  expect(round.left(90_000)).toBe(0);
  expect([round.found, round.total]).toEqual([[{ word: 'tree', stars: 2 }], 2]);
});

test('after the time is up, a round can go on with no limit', () => {
  const round = createRound({ words: new Set(['tea']), letters: new Set('tea'), seconds: 1, now: 0 });
  expect(round.add('tea', 5000)).toEqual({ ok: false, reason: 'over' });
  round.resume();
  expect(round.add('tea', 900000).ok).toBe(true);
  expect(round.total).toBeGreaterThan(0);
});
