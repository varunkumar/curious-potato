// Makes rungs/words.txt and rungs/common.txt. Run it with: node scripts/rungs-words.js
// words.txt: every word of 3 to 6 letters in marble-rain/words.txt (ENABLE, public domain), without the blocked words.
// common.txt: the words of scripts/rungs-common.txt that are in words.txt. A puzzle starts and ends on a common word.
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const list = (text) => text.split('\n').filter((line) => !line.startsWith('#')).flatMap((line) => line.split(/\s+/)).filter(Boolean);
const byLength = (a, b) => a.length - b.length || (a < b ? -1 : 1);

const blocked = new Set(list(read('scripts/rungs-blocked.txt')));
const all = list(read('marble-rain/words.txt')).filter((word) => /^[a-z]{3,6}$/.test(word) && !blocked.has(word)).sort(byLength);
const known = new Set(all);
const wanted = [...new Set(list(read('scripts/rungs-common.txt')))].filter((word) => /^[a-z]{3,6}$/.test(word));
const common = wanted.filter((word) => known.has(word)).sort(byLength);

writeFileSync(new URL('rungs/words.txt', root), `${all.join('\n')}\n`);
writeFileSync(new URL('rungs/common.txt', root), `${common.join('\n')}\n`);
for (let n = 3; n <= 6; n++) console.log(`${n} letters: ${all.filter((w) => w.length === n).length} words, ${common.filter((w) => w.length === n).length} common`);
console.log(`Not in the public domain list, or blocked: ${wanted.filter((word) => !known.has(word)).join(' ') || 'none'}`);
