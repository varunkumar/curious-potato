// Makes marble-rain/words-ta.txt. Run it with: node scripts/tamil-words.js
// All sources are free to use: see docs/superpowers/specs/2026-12-15-marble-rain-tamil-design.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { units } from '../marble-rain/tamil.js';

const NOUNS = 'https://raw.githubusercontent.com/KaniyamFoundation/all_tamil_nouns/686e44d694574b28dd0b8d277f69f003392bb3bc/nouns/';
const CATEGORIES = [
  'அணிகலன்', 'உடல்', 'உடைகள்', 'உணவு', 'உறவுகள்', 'கீரை', 'காய்கறி', 'செடி', 'சமையலறை', 'பறவைகளின்_தமிழ்ப்_பெயர்கள்',
  'பூ', 'மரம்', 'மளிகைப்_பொருட்கள்', 'மூலிகைப்_பெயர்கள்', 'வண்ணங்கள்', 'வீட்டு_உபயோகப்_பொருட்கள்', 'தொழில்', 'கொடி',
];
const FORMS = 'SELECT DISTINCT ?f WHERE { ?l dct:language wd:Q5885; ontolex:lexicalForm/ontolex:representation ?f }';

async function read(url) {
  const response = await fetch(url, { headers: { Accept: 'text/csv', 'User-Agent': 'wordlist-build/1.0' } });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.text();
}

const texts = await Promise.all([
  read(`https://query.wikidata.org/sparql?query=${encodeURIComponent(FORMS)}`),
  ...CATEGORIES.map((name) => read(`${NOUNS}${encodeURIComponent(name)}.txt`)),
]);
texts.push(readFileSync(new URL('tamil-common.txt', import.meta.url), 'utf8'));

// A phrase gives its words. A word with a letter that no marble has is left out.
const words = new Set(texts.join('\n').normalize('NFC').split(/[^஀-௿‌‍]+/));
const good = [...words].filter((word) => {
  const parts = units(word);
  return parts && parts.length >= 2 && parts.length <= 7;
}).sort();

writeFileSync(new URL('../marble-rain/words-ta.txt', import.meta.url), `${good.join('\n')}\n`);
console.log(`${good.length} words`);
