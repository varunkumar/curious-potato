import { test, expect } from 'vitest';
import { allDocs, countLines, MAX_LINES, tooLong } from '../../scripts/check-docs.js';

test('each doc is 200 lines or less', () => {
  expect(allDocs().length).toBeGreaterThan(3);
  expect(tooLong(allDocs())).toEqual([]);
});

test('a doc with one line too many is reported', () => {
  const text = 'a\n'.repeat(MAX_LINES);
  expect(countLines(text)).toBe(MAX_LINES);
  expect(tooLong(['a.md'], () => text)).toEqual([]);
  expect(tooLong(['a.md'], () => `${text}b`)).toHaveLength(1);
});
