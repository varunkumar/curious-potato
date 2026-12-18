import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8').split('\n').filter(Boolean);
const words = read('../../rungs/words.txt');
const enable = new Set(read('../../marble-rain/words.txt'));
const count = (n) => words.filter((word) => word.length === n).length;

describe('rungs word list', () => {
  it('has only lowercase words of 3 to 6 letters, with no duplicates', () => {
    expect(words.every((word) => /^[a-z]{3,6}$/.test(word))).toBe(true);
    expect(new Set(words).size).toBe(words.length);
  });
  it('has enough words of each length', () => {
    expect(count(3)).toBeGreaterThanOrEqual(400);
    expect(count(4)).toBeGreaterThanOrEqual(1500);
    expect(count(5)).toBeGreaterThanOrEqual(1700);
    expect(count(6)).toBeGreaterThanOrEqual(1900);
  });
  it('has the words of the example ladder', () => {
    for (const word of 'soft sort port part fart farm harm hard'.split(' ')) expect(words).toContain(word);
  });
  it('has everyday words such as bot, and no rare word such as tyee or dorr', () => {
    expect(words).toContain('bot');
    for (const word of ['tyee', 'dorr']) expect(words).not.toContain(word);
  });
  it('has only words from the public domain list', () => {
    expect(words.filter((word) => !enable.has(word))).toEqual([]);
  });
});
