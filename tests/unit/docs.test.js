import { test, expect } from 'vitest';
import {
  allDocs, countLines, EM_DASH, MAX_LINES, MAX_WORDS, problemsOf, sentences, tooLong, wordCount,
} from '../../scripts/check-docs.js';

const words = (n) => Array.from({ length: n }, () => 'word').join(' ');

test('each doc follows the rules', () => {
  expect(allDocs().length).toBeGreaterThan(3);
  expect(problemsOf(allDocs())).toEqual([]);
});

test('README.md is a doc under the rules', () => {
  expect(allDocs()).toContain('README.md');
});

test('a doc with one line too many is reported', () => {
  const text = 'a\n'.repeat(MAX_LINES);
  expect(countLines(text)).toBe(MAX_LINES);
  expect(tooLong(['a.md'], () => text)).toEqual([]);
  expect(tooLong(['a.md'], () => `${text}b`)).toHaveLength(1);
});

test('an em dash is reported with its line', () => {
  const found = problemsOf(['a.md'], () => `ok\nbad ${EM_DASH} here\n`);
  expect(found).toHaveLength(1);
  expect(found[0]).toContain('a.md:2');
});

test('a long sentence is reported in a rules doc only', () => {
  const text = `${words(MAX_WORDS + 1)}.\n`;
  expect(problemsOf(['AGENTS.md'], () => text)).toHaveLength(1);
  expect(problemsOf(['docs/agents/hooks.md'], () => text)).toHaveLength(1);
  expect(problemsOf(['docs/superpowers/specs/a.md'], () => text)).toEqual([]);
  expect(problemsOf(['AGENTS.md'], () => `${words(MAX_WORDS)}.\n`)).toEqual([]);
});

test('code, tables, headings and links are not counted as prose', () => {
  const long = words(40);
  const text = `# ${long}\n\n\`\`\`\n${long}.\n\`\`\`\n\n| ${long} |\n| --- |\n\nSee [${words(3)}](${long.replace(/ /g, '/')}).\n`;
  expect(problemsOf(['README.md'], () => text)).toEqual([]);
});

test('sentences splits a list into one sentence for each item', () => {
  expect(sentences('- One two.\n- Three four.\n')).toEqual(['One two.', 'Three four.']);
  expect(wordCount('One two three.')).toBe(3);
});
