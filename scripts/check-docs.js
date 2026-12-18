// Checks the docs. Claude Code, Codex, the git pre-commit hook and `npm test` use it.
//   node scripts/check-docs.js            all docs
//   node scripts/check-docs.js --staged   the docs in the next commit (git pre-commit hook)
//   node scripts/check-docs.js --changed  the docs that changed or are new (agent hooks)
//   node scripts/check-docs.js --install  adds the git pre-commit hook
// Rules:
//   1. A doc has 200 lines or less.
//   2. A doc has no em dash.
//   3. A doc in STE_DOCS has no sentence of more than 25 words (ASD-STE100).
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const MAX_LINES = 200;
export const MAX_WORDS = 25;
export const EM_DASH = '\u2014';
// The docs that must follow ASD-STE100. The docs of old designs and plans only get the first two rules.
export const STE_DOCS = [/^README\.md$/, /^AGENTS\.md$/, /^CLAUDE\.md$/, /^docs\/agents\/.*\.md$/];

export const countLines = (text) => text.split('\n').length - (text.endsWith('\n') ? 1 : 0);

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const names = (...args) => git(...args).split('\0').filter(Boolean);

export const allDocs = () => names('ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', '*.md')
  .filter(existsSync);

// Returns the prose sentences of a doc. Code, tables, headings and links are not prose.
export function sentences(text) {
  const prose = text
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/`[^`]*`/g, 'code')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__/g, '');
  const result = [];
  let paragraph = [];
  const flush = () => {
    result.push(...paragraph.join(' ').split(/(?<=[.!?])\s+/));
    paragraph = [];
  };
  for (const raw of prose.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith('|')) flush();
    else if (/^([-*]|\d+\.)\s/.test(line)) { flush(); paragraph.push(line.replace(/^([-*]|\d+\.)\s+/, '')); }
    else paragraph.push(line);
  }
  flush();
  return result.map((s) => s.trim()).filter(Boolean);
}

export const wordCount = (sentence) => sentence.split(/\s+/).filter(Boolean).length;

// Returns one message for each problem.
export function problemsOf(files, read = (file) => readFileSync(file, 'utf8')) {
  return files.flatMap((file) => {
    const text = read(file);
    const found = [];
    const lines = countLines(text);
    if (lines > MAX_LINES) found.push(`${file}: ${lines} lines. Keep each doc at ${MAX_LINES} lines or less.`);
    text.split('\n').forEach((line, i) => {
      if (line.includes(EM_DASH)) found.push(`${file}:${i + 1}: em dash. Use a comma, a period, a colon or a hyphen.`);
    });
    if (STE_DOCS.some((pattern) => pattern.test(file))) {
      for (const sentence of sentences(text)) {
        const words = wordCount(sentence);
        if (words > MAX_WORDS) found.push(`${file}: ${words} words in one sentence (maximum ${MAX_WORDS}): "${sentence.slice(0, 60)}..."`);
      }
    }
    return found;
  });
}

// Kept for the old name.
export const tooLong = (files, read) => problemsOf(files, read).filter((message) => / lines\. Keep/.test(message));

const SHIM = '#!/bin/sh\n[ ! -x .githooks/pre-commit ] || exec .githooks/pre-commit "$@"\n';

// The git hook is a small shim. The checks are in `.githooks/pre-commit`, which git tracks.
function install() {
  try {
    const hook = `${git('rev-parse', '--git-path', 'hooks').trim()}/pre-commit`;
    // Keep a hook that a person wrote. Replace our own older one.
    if (existsSync(hook) && !readFileSync(hook, 'utf8').includes('check-docs.js') && readFileSync(hook, 'utf8') !== SHIM) return;
    writeFileSync(hook, SHIM);
    chmodSync(hook, 0o755);
  } catch {
    // No git here, as in some build machines.
  }
}

function main(mode) {
  if (mode === '--install') return install();
  let files;
  if (mode === '--staged') {
    files = names('diff', '--cached', '--name-only', '-z', '--diff-filter=ACMR', '--', '*.md');
  } else if (mode === '--changed' || mode === '--hook') {
    files = [...new Set([
      ...names('diff', '--name-only', '-z', 'HEAD', '--', '*.md'),
      ...names('ls-files', '-z', '--others', '--exclude-standard', '--', '*.md'),
    ])].filter(existsSync);
  } else {
    files = allDocs();
  }
  const problems = problemsOf(files, mode === '--staged' ? (file) => git('show', `:${file}`) : undefined);
  if (!problems.length) return;
  console.error(problems.join('\n'));
  // Claude Code and Codex give the message back to the agent on exit code 2.
  process.exitCode = mode === '--changed' || mode === '--hook' ? 2 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main(process.argv[2]);
