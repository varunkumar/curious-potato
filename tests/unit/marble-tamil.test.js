import { readFileSync } from 'node:fs';
import { test, expect } from 'vitest';
import { CONSONANTS, forms, press, units, VOWELS } from '../../marble-rain/tamil.js';
import { countShort, createBag, createRound, parseWords, READY, shortWords, stars } from '../../marble-rain/words.js';

const list = parseWords(readFileSync(new URL('../../marble-rain/words-ta.txt', import.meta.url), 'utf8'));
const short = shortWords(list, 'ta');
const seeded = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

test('a word splits into the letters that people read', () => {
  expect(units('அம்மா')).toEqual(['அ', 'ம்', 'மா']);
  expect(units('கொக்கு')).toEqual(['கொ', 'க்', 'கு']);
  expect(units('ஜன்னல்')).toBeNull(); // no marble has this letter
  expect(units('cat')).toBeNull();
});

test('a consonant has 13 forms', () => {
  expect(forms('க')).toEqual(['க்', 'க', 'கா', 'கி', 'கீ', 'கு', 'கூ', 'கெ', 'கே', 'கை', 'கொ', 'கோ', 'கௌ']);
  expect([VOWELS.length, CONSONANTS.length]).toEqual([12, 18]);
});

test('a vowel after a consonant makes one uyirmei letter', () => {
  const type = (...keys) => keys.reduce(press, []);
  expect(type('அ', 'ம')).toEqual(['அ', 'ம']);
  expect(type('ம', 'ஆ')).toEqual(['மா']);
  expect(type('ம', 'அ')).toEqual(['ம']);
  expect(press(['க்'], 'இ')).toEqual(['கி']);
  expect(press(['கா'], 'இ')).toEqual(['கா', 'இ']);
  expect(press(['ம'], '்')).toEqual(['ம்']); // a sign from a Tamil keyboard
  expect(press(['மா'], '்')).toEqual(['மா']);
});

test('the Tamil list has words of 2 to 7 letters, each only once', () => {
  expect(list.length).toBeGreaterThan(100000);
  expect(new Set(list).size).toBe(list.length);
  expect(list.every((word) => units(word)?.length >= 2 && units(word).length <= 7)).toBe(true);
  for (const word of ['அம்மா', 'மரம்', 'கடல்', 'பூனை', 'யானை']) expect(list).toContain(word);
});

test('any 8 Tamil letters in a row from the bag give many short words', () => {
  let least = Infinity;
  for (let seed = 1; seed <= 20; seed++) {
    const bag = createBag(seeded(seed * 7919), 'ta');
    const letters = Array.from({ length: 60 }, bag);
    expect(letters.every((letter) => VOWELS.includes(letter) || CONSONANTS.includes(letter))).toBe(true);
    for (let i = 0; i + 8 <= letters.length; i++) {
      least = Math.min(least, countShort(short, new Set(letters.slice(i, i + 8)), 'ta'));
    }
  }
  expect(least).toBeGreaterThanOrEqual(READY);
}, 60000); // it scans a list of 100000 words 1000 times, so a slow build machine needs more than 5 seconds

test('a Tamil round: a consonant gives all its forms, and a vowel must be caught', () => {
  const round = createRound({ words: new Set(['அம்மா', 'மா', 'ஆடு']), letters: new Set(['அ', 'ம']), lang: 'ta', now: 0 });
  expect(round.add('அம்மா', 1)).toEqual({ ok: true, stars: 2 });
  expect(round.add('மா', 1)).toEqual({ ok: false, reason: 'short' });
  expect(round.add('ஆடு', 1)).toEqual({ ok: false, reason: 'letters' });
});

test('a rare Tamil consonant gives one more star', () => {
  expect(['கடல்', 'பழம்'].map((word) => stars(word))).toEqual([2, 3]);
});

test('the list has everyday words, with verbs and endings', () => {
  const words = new Set(list);
  for (const word of ['சாப்பாடு', 'செய்தான்', 'இருக்கிறது', 'வாருங்கள்', 'நடந்தான்', 'பள்ளிக்கூடம்', 'வணக்கம்', 'குழந்தை']) {
    expect(words.has(word), word).toBe(true);
  }
});

test('shortWords keeps the words that countShort can count, and the count stays the same', () => {
  expect(short.length).toBeLessThan(list.length / 2);
  const letters = new Set('கமலபவ');
  expect(countShort(short, letters, 'ta')).toBe(countShort(list, letters, 'ta'));
});
