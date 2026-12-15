// Keeps each doc at 200 lines or less.
//   node scripts/check-docs.js            all docs
//   node scripts/check-docs.js --staged   the docs in the next commit (git pre-commit hook)
//   node scripts/check-docs.js --hook     the doc that Claude Code just changed (PostToolUse hook)
//   node scripts/check-docs.js --install  adds the git pre-commit hook, if there is none
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const MAX_LINES = 200;

export const countLines = (text) => text.split('\n').length - (text.endsWith('\n') ? 1 : 0);

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const names = (...args) => git(...args).split('\0').filter(Boolean);

export const allDocs = () => names('ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', '*.md')
  .filter(existsSync);

// Returns one message for each doc that is too long.
export function tooLong(files, read = (file) => readFileSync(file, 'utf8')) {
  return files.flatMap((file) => {
    const lines = countLines(read(file));
    return lines > MAX_LINES ? [`${file}: ${lines} lines. Keep each doc at ${MAX_LINES} lines or less.`] : [];
  });
}

function install() {
  try {
    const hook = join(git('rev-parse', '--git-path', 'hooks').trim(), 'pre-commit');
    if (existsSync(hook)) return;
    // A branch without this script must still commit.
    writeFileSync(hook, '#!/bin/sh\n[ ! -f scripts/check-docs.js ] || node scripts/check-docs.js --staged\n', { mode: 0o755 });
  } catch {
    // No git here, as in some build machines.
  }
}

function main(mode) {
  if (mode === '--install') return install();
  let problems;
  if (mode === '--hook') {
    const file = JSON.parse(readFileSync(0, 'utf8')).tool_input?.file_path;
    problems = file?.endsWith('.md') && existsSync(file) ? tooLong([file]) : [];
  } else if (mode === '--staged') {
    const files = names('diff', '--cached', '--name-only', '-z', '--diff-filter=ACMR', '--', '*.md');
    problems = tooLong(files, (file) => git('show', `:${file}`));
  } else {
    problems = tooLong(allDocs());
  }
  if (!problems.length) return;
  console.error(problems.join('\n'));
  // Claude Code gives the message back to the agent on exit code 2.
  process.exitCode = mode === '--hook' ? 2 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main(process.argv[2]);
