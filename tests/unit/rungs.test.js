import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FIRST, LEVELS, createGraph, dailySeed, hint, makePuzzle, matches, shortestPath, trimTo } from '../../rungs/ladder.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8').split('\n').filter(Boolean);
const words = read('../../rungs/words.txt');
const g = createGraph(words, read('../../rungs/common.txt'));
const differByOne = (a, b) => a.length === b.length && [...a].filter((c, i) => c !== b[i]).length === 1;
const isPath = (path) => path.every((word, i) => g.has(word) && (i === 0 || differByOne(path[i - 1], word)));

describe('graph', () => {
  it('finds the shortest path of the first puzzle', () => {
    const path = shortestPath(g, FIRST.start, FIRST.target);
    expect(path[0]).toBe('soft');
    expect(path.at(-1)).toBe('hard');
    expect(path.length - 1).toBeLessThanOrEqual(8);
    expect(isPath(path)).toBe(true);
  });
  it('returns null for words with no link and one word for equal words', () => {
    expect(shortestPath(g, 'soft', 'cat')).toBeNull();
    expect(shortestPath(g, 'soft', 'soft')).toEqual(['soft']);
  });
  it('lists the letters that make a real word at one place', () => {
    expect(g.choices('soft', 0)).toContain('l');
    expect(g.choices('soft', 0)).not.toContain('s');
    for (const c of g.choices('hard', 3)) expect(g.has(`har${c}`)).toBe(true);
    expect(g.choices('hard', 3)).not.toContain('d');
  });
  it('accepts everyday words such as bot', () => {
    expect(g.has('bot')).toBe(true);
    expect(g.choices('bat', 2)).toContain('g');
    expect(g.choices('bat', 1)).toContain('o');
  });
  it('leaves out the words that a choice must not repeat', () => {
    expect(g.choices('soft', 0, new Set(['loft']))).not.toContain('l');
    expect(g.choices('soft', 0)).toContain('l');
  });
  it('has no blocked word', () => {
    const blocked = read('../../scripts/rungs-blocked.txt').filter((l) => !l.startsWith('#')).flatMap((l) => l.split(/\s+/));
    expect(blocked.filter((word) => g.has(word))).toEqual([]);
  });
  it('has neighbors that differ by one letter', () => {
    for (const n of g.neighbors('port')) expect(differByOne('port', n)).toBe(true);
  });
});

describe('play helpers', () => {
  it('hint is one step closer to the target', () => {
    const next = hint(g, ['soft'], 'hard');
    expect(differByOne('soft', next)).toBe(true);
    expect(shortestPath(g, next, 'hard').length).toBe(shortestPath(g, 'soft', 'hard').length - 1);
  });
  it('hint still works after the player leaves the shortest path', () => {
    const detour = ['soft', 'sort', 'sore'];
    const next = hint(g, detour, 'hard');
    expect(next).not.toBeNull();
    expect(differByOne('sore', next)).toBe(true);
  });
  it('hint never gives a word that is on the path already', () => {
    for (const path of [['soft'], ['soft', 'sort'], ['soft', 'sort', 'sore'], ['soft', 'loft', 'lift']]) {
      expect(path).not.toContain(hint(g, path, 'hard'));
    }
  });
  it('hint is null at the target', () => {
    expect(hint(g, ['soft', 'hard'], 'hard')).toBeNull();
  });
  it('trimTo keeps the rungs up to an index', () => {
    expect(trimTo(['a', 'b', 'c'], 1)).toEqual(['a', 'b']);
    expect(trimTo(['a', 'b', 'c'], 5)).toEqual(['a', 'b', 'c']);
  });
  it('matches marks the letters that are the same at the same place', () => {
    expect(matches('port', 'hard')).toEqual([false, false, true, false]);
  });
});

describe('puzzles', () => {
  for (const [level, { letters, min, max }] of Object.entries(LEVELS)) {
    it(`every ${level} puzzle has a solution in the step range`, () => {
      const seeds = [
        ...Array.from({ length: 365 }, (_, i) => dailySeed(new Date(2026, 0, 1 + i), level)),
        ...Array.from({ length: 200 }, (_, i) => i * 7919 + 13),
      ];
      const steps = new Set();
      for (const seed of seeds) {
        const puzzle = makePuzzle(g, level, seed);
        expect(letters).toContain(puzzle.start.length);
        expect(puzzle.start).not.toBe(puzzle.target);
        expect(isPath(puzzle.par)).toBe(true);
        expect(new Set(puzzle.par).size).toBe(puzzle.par.length);
        expect(g.isCommon(puzzle.start) && g.isCommon(puzzle.target)).toBe(true);
        expect(puzzle.par[0]).toBe(puzzle.start);
        expect(puzzle.par.at(-1)).toBe(puzzle.target);
        expect(shortestPath(g, puzzle.start, puzzle.target).length).toBe(puzzle.par.length);
        const n = puzzle.par.length - 1;
        expect(n).toBeGreaterThanOrEqual(min);
        expect(n).toBeLessThanOrEqual(max);
        steps.add(n);
      }
      expect(steps.has(min)).toBe(true);
      expect(steps.has(max)).toBe(true);
    }, 30000);
  }
  it('gives equal puzzles for one seed', () => {
    expect(makePuzzle(g, 'medium', 42)).toEqual(makePuzzle(g, 'medium', 42));
  });
  it('gives each date and level its own seed, and one seed for one local date', () => {
    expect(dailySeed(new Date(2026, 5, 1, 1), 'easy')).toBe(dailySeed(new Date(2026, 5, 1, 23), 'easy'));
    expect(dailySeed(new Date(2026, 5, 1), 'easy')).not.toBe(dailySeed(new Date(2026, 5, 2), 'easy'));
    expect(dailySeed(new Date(2026, 5, 1), 'easy')).not.toBe(dailySeed(new Date(2026, 5, 1), 'hard'));
  });
});
