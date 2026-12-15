// The rules of the word game: the letters on the marbles, and one timed round. No drawing.

export const SECONDS = 60; // the length of a round
export const LONGEST = 7; // the longest word in the list
export const READY = 10; // words of 3 and 4 letters that the basket must allow before a round

const VOWELS = 'AAAAAEEEEEEIIIOOOOUU';
const OTHERS = 'RRRSSSSTTTTNNNLLDDMPPBCGHKWY';
const PATTERN = 'CVCCV'; // 2 vowels in each 5 letters, so that words are possible early

// Returns a function that gives the next letter. A letter does not come back for 4 marbles,
// so a small group of marbles has different letters.
export function createBag(random = Math.random) {
  const decks = { V: '', C: '' };
  const recent = [];
  let next = 0;
  return () => {
    const kind = PATTERN[next++ % PATTERN.length];
    const fresh = () => [...decks[kind]].filter((letter) => !recent.includes(letter));
    if (!fresh().length) decks[kind] += kind === 'V' ? VOWELS : OTHERS;
    const choice = fresh();
    const letter = choice[Math.floor(random() * choice.length)];
    decks[kind] = decks[kind].replace(letter, '');
    recent.push(letter);
    if (recent.length > 4) recent.shift();
    return letter.toLowerCase();
  };
}

export const parseWords = (text) => text.split(/\s+/).filter(Boolean);

const fits = (word, letters) => [...word].every((letter) => letters.has(letter));

export const countShort = (words, letters) =>
  words.reduce((sum, word) => sum + (word.length <= 4 && fits(word, letters) ? 1 : 0), 0);

// 1 star for 3 letters, 1 more for each more letter, and 1 more for a rare letter.
export const stars = (word) => Math.min(5, word.length - 2 + (/[jkqvwxz]/.test(word) ? 1 : 0));

// One round. A letter in the basket can be used as many times as the player wants.
export function createRound({ words, letters, seconds = SECONDS, now }) {
  const end = now + seconds * 1000;
  const found = [];
  const left = (time) => Math.max(0, Math.ceil((end - time) / 1000));
  function refuse(word, time) {
    if (!left(time)) return 'over';
    if (word.length < 3) return 'short';
    if (!fits(word, letters)) return 'letters';
    if (found.some((other) => other.word === word)) return 'repeat';
    return words.has(word) ? null : 'unknown';
  }
  return {
    found,
    left,
    get total() { return found.reduce((sum, one) => sum + one.stars, 0); },
    add(word, time) {
      const reason = refuse(word, time);
      if (reason) return { ok: false, reason };
      found.push({ word, stars: stars(word) });
      return { ok: true, stars: stars(word) };
    },
  };
}
