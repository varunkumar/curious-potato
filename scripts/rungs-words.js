// Makes rungs/words.txt and rungs/common.txt. Run it with: node scripts/rungs-words.js
// words.txt: the steps a player may use. These are the words of scripts/rungs-common.txt and scripts/rungs-frequent.txt
// that are in marble-rain/words.txt (ENABLE, public domain), without the blocked words.
// common.txt: the words of scripts/rungs-common.txt that are in words.txt. A puzzle starts and ends on a common word.
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const list = (text) => text.split('\n').filter((line) => !line.startsWith('#')).flatMap((line) => line.split(/\s+/)).filter(Boolean);
const byLength = (a, b) => a.length - b.length || (a < b ? -1 : 1);

const blocked = new Set(list(read('scripts/rungs-blocked.txt')));
const enable = new Set(list(read('marble-rain/words.txt')));
const wanted = [...new Set(list(read('scripts/rungs-common.txt')))].filter((word) => /^[a-z]{3,6}$/.test(word));
const known = new Set(enable);
const common = wanted.filter((word) => known.has(word) && !blocked.has(word)).sort(byLength);
const more = list(read('scripts/rungs-frequent.txt')).filter((word) => /^[a-z]{3,6}$/.test(word) && known.has(word) && !blocked.has(word));
const all = [...new Set([...common, ...more])].sort(byLength);

writeFileSync(new URL('rungs/words.txt', root), `${all.join('\n')}\n`);
writeFileSync(new URL('rungs/common.txt', root), `${common.join('\n')}\n`);
for (let n = 3; n <= 6; n++) console.log(`${n} letters: ${all.filter((w) => w.length === n).length} words, ${common.filter((w) => w.length === n).length} common`);
console.log(`Not in the public domain list, or blocked: ${wanted.filter((word) => !known.has(word)).join(' ') || 'none'}`);
