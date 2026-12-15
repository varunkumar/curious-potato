// The rules of the word game: the letters on the marbles, and one timed round. No drawing.
// `lang` is 'en' or 'ta'. A Tamil letter is one unit of tamil.js, and a marble has its base letter.

import { units } from './tamil.js';

export const SECONDS = 120; // the length of a round
export const LONGEST = 7; // the longest word in the lists
export const READY = 10; // short words that the basket must allow before a round

// A pattern tells which deck gives each marble. A rare letter is in its deck only once.
const RULES = {
  en: {
    V: 'AAAAAEEEEEEIIIOOOOUU',
    C: 'RRRSSSSTTTTNNNLLDDMPPBCGHKWY',
    pattern: 'CVCCV', // 2 vowels in each 5 letters, so that words are possible early
    split: (word) => [...word],
    shortest: 3,
    rare: /[jkqvwxz]/,
  },
  ta: {
    V: 'அஅஅஅஆஆஆஇஇஈஉஉஊஎஏஐஒஓஔ',
    C: 'கககககததததடடடலலலமமமளளளனனனவவவயயயபபபரரரசசசஙநணறழஞ',
    pattern: 'CCVCC', // a consonant gives all its forms, so a word needs few vowels
    split: (word) => units(word) ?? [],
    shortest: 2,
    rare: /[ஞழ]/,
  },
};
export const shortest = (lang) => RULES[lang].shortest;
export const lengthOf = (word, lang = 'en') => RULES[lang].split(word).length;

// Returns a function that gives the next letter. A letter does not come back for 4 marbles,
// so a small group of marbles has different letters.
export function createBag(random = Math.random, lang = 'en') {
  const { V, C, pattern } = RULES[lang];
  const decks = { V: '', C: '' };
  const recent = [];
  let next = 0;
  return () => {
    const kind = pattern[next++ % pattern.length];
    const fresh = () => [...decks[kind]].filter((letter) => !recent.includes(letter));
    if (!fresh().length) decks[kind] += kind === 'V' ? V : C;
    const choice = fresh();
    const letter = choice[Math.floor(random() * choice.length)];
    decks[kind] = decks[kind].replace(letter, '');
    recent.push(letter);
    if (recent.length > 4) recent.shift();
    return letter.toLowerCase();
  };
}

export const parseWords = (text) => text.split(/\s+/).filter(Boolean);

// A letter fits when the basket has its base: the first code point of a Tamil letter.
function fits(parts, letters) {
  return parts.length > 0 && parts.every((part) => letters.has(part[0]));
}

// The words that countShort can count. Keep them once, because a long list is slow to split.
export function shortWords(words, lang = 'en') {
  const { split, shortest: least } = RULES[lang];
  return words.filter((word) => split(word).length <= least + 1);
}

export function countShort(words, letters, lang = 'en') {
  const { split, shortest: least } = RULES[lang];
  return words.reduce((sum, word) => {
    const parts = split(word);
    return sum + (parts.length <= least + 1 && fits(parts, letters) ? 1 : 0);
  }, 0);
}

// 1 star for the shortest word, 1 more for each more letter, and 1 more for a rare letter.
export function stars(word, lang = /[\u0b80-\u0bff]/.test(word) ? 'ta' : 'en') {
  const { shortest: least, rare } = RULES[lang];
  return Math.min(5, lengthOf(word, lang) - least + 1 + (rare.test(word) ? 1 : 0));
}

// One round. A letter in the basket can be used as many times as the player wants.
export function createRound({ words, letters, lang = 'en', seconds = SECONDS, now }) {
  const end = now + seconds * 1000;
  const found = [];
  let free = false; // after the time is up, a player can keep going with no limit
  const left = (time) => Math.max(0, Math.ceil((end - time) / 1000));
  function refuse(word, time) {
    if (!free && !left(time)) return 'over';
    const parts = RULES[lang].split(word);
    if (parts.length < RULES[lang].shortest) return 'short';
    if (!fits(parts, letters)) return 'letters';
    if (found.some((other) => other.word === word)) return 'repeat';
    return words.has(word) ? null : 'unknown';
  }
  return {
    found,
    left,
    resume() { free = true; },
    get total() { return found.reduce((sum, one) => sum + one.stars, 0); },
    add(word, time) {
      const reason = refuse(word, time);
      if (reason) return { ok: false, reason };
      const won = stars(word, lang);
      found.push({ word, stars: won });
      return { ok: true, stars: won };
    },
  };
}
