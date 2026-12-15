// Makes marble-rain/words-ta.txt. Run it with: node scripts/tamil-words.js
// All sources are free to use: see docs/superpowers/specs/2026-12-15-marble-rain-tamil-design.md.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { units } from '../marble-rain/tamil.js';

const NOUNS = 'https://raw.githubusercontent.com/KaniyamFoundation/all_tamil_nouns/686e44d694574b28dd0b8d277f69f003392bb3bc/nouns/';
const CATEGORIES = [
  'அணிகலன்', 'உடல்', 'உடைகள்', 'உணவு', 'உறவுகள்', 'கீரை', 'காய்கறி', 'செடி', 'சமையலறை', 'பறவைகளின்_தமிழ்ப்_பெயர்கள்',
  'பூ', 'மரம்', 'மளிகைப்_பொருட்கள்', 'மூலிகைப்_பெயர்கள்', 'வண்ணங்கள்', 'வீட்டு_உபயோகப்_பொருட்கள்', 'தொழில்', 'கொடி',
];
// Kaniyam counted the words of Tamil news, stories, books and Wikipedia, and put the counts in the public domain.
const COUNTS = 'https://raw.githubusercontent.com/KaniyamFoundation/all_tamil_words/a8eeb4b0cea35c515f17224e669c774d535fed46/words_and_frequency.tar.bz2';
// A counted word stays when it is in 3 or more sources and has 3 uses, or when it has 15 uses. This drops most typos.
const COMMON = { sources: 3, uses: 3, often: 15 };
const FORMS = 'SELECT DISTINCT ?f WHERE { ?l dct:language wd:Q5885; ontolex:lexicalForm/ontolex:representation ?f }';

async function read(url) {
  const response = await fetch(url, { headers: { Accept: 'text/csv', 'User-Agent': 'wordlist-build/1.0' } });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.text();
}

const countsData = await fetch(COUNTS, { headers: { 'User-Agent': 'wordlist-build/1.0' } })
  .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error(response.statusText))));
const texts = await Promise.all([
  read(`https://query.wikidata.org/sparql?query=${encodeURIComponent(FORMS)}`),
  ...CATEGORIES.map((name) => read(`${NOUNS}${encodeURIComponent(name)}.txt`)),
]);
texts.push(readFileSync(new URL('tamil-common.txt', import.meta.url), 'utf8'));

// The counts file has one list for each source: lines of "word,count" or "word count".
function counted() {
  const dir = mkdtempSync(join(tmpdir(), 'tamil-counts-'));
  try {
    execFileSync('tar', ['xj', '-C', dir], { input: Buffer.from(countsData) });
    const total = new Map();
    const sources = new Map();
    const folder = join(dir, 'words_and_frequency');
    for (const name of readdirSync(folder)) {
      const seen = new Set();
      for (const line of readFileSync(join(folder, name), 'utf8').split('\n')) {
        const [, word, number] = line.normalize('NFC').match(/^([஀-௿‌‍]+)[,\s]+(\d+)\s*$/) ?? [];
        if (!word || seen.has(word)) continue;
        seen.add(word);
        total.set(word, (total.get(word) ?? 0) + Number(number));
        sources.set(word, (sources.get(word) ?? 0) + 1);
      }
    }
    return [...total].filter(([word, uses]) =>
      (sources.get(word) >= COMMON.sources && uses >= COMMON.uses) || uses >= COMMON.often).map(([word]) => word);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// A phrase gives its words. A word with a letter that no marble has is left out.
const words = new Set([...texts.join('\n').normalize('NFC').split(/[^஀-௿‌‍]+/), ...counted()]);
const good = [...words].filter((word) => {
  const parts = units(word);
  return parts && parts.length >= 2 && parts.length <= 7;
}).sort();

writeFileSync(new URL('../marble-rain/words-ta.txt', import.meta.url), `${good.join('\n')}\n`);
console.log(`${good.length} words`);
