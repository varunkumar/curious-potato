// Makes rungs/words.txt. Run it with: node scripts/rungs-words.js
// It keeps each word of scripts/rungs-common.txt that is in marble-rain/words.txt (ENABLE, public domain).
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

const enable = new Set(read('marble-rain/words.txt').split('\n').filter(Boolean));
const wanted = read('scripts/rungs-common.txt')
  .split('\n')
  .filter((line) => !line.startsWith('#'))
  .flatMap((line) => line.split(/\s+/))
  .filter(Boolean);

const unique = [...new Set(wanted)].filter((word) => /^[a-z]{3,6}$/.test(word));
const kept = unique.filter((word) => enable.has(word)).sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
const dropped = unique.filter((word) => !enable.has(word));

writeFileSync(new URL('rungs/words.txt', root), `${kept.join('\n')}\n`);
for (let n = 3; n <= 6; n++) console.log(`${n} letters: ${kept.filter((word) => word.length === n).length}`);
console.log(`Dropped (not in the public domain list): ${dropped.join(' ') || 'none'}`);
