// The Tamil letters. A marble has a vowel (uyir) or a consonant (mei). No drawing.

export const VOWELS = [...'அஆஇஈஉஊஎஏஐஒஓஔ'];
export const CONSONANTS = [...'கஙசஞடணதநபமயரலவழளறன'];
// The sign that each vowel puts on a consonant. அ has no sign.
const SIGNS = ['', 'ா', 'ி', 'ீ', 'ு', 'ூ', 'ெ', 'ே', 'ை', 'ொ', 'ோ', 'ௌ'];
const PULLI = '்';

const UNIT = new RegExp(`[${CONSONANTS.join('')}][${SIGNS.join('')}${PULLI}]?|[${VOWELS.join('')}]`, 'g');

// The letters of a word as people read them, or null when no marbles can make it.
export function units(word) {
  const parts = word.match(UNIT);
  return parts && parts.join('') === word ? parts : null;
}

export const forms = (consonant) => [consonant + PULLI, ...SIGNS.map((sign) => consonant + sign)];

// The typed letters after one more key: a consonant, a vowel or a sign.
// A vowel after a plain consonant makes one letter with it.
export function press(typed, key) {
  const last = typed.at(-1) ?? '';
  const plain = CONSONANTS.includes(last[0]) && (last.length === 1 || last[1] === PULLI);
  const vowel = VOWELS.indexOf(key);
  if (vowel >= 0) return plain ? [...typed.slice(0, -1), last[0] + SIGNS[vowel]] : [...typed, key];
  if (CONSONANTS.includes(key)) return [...typed, key];
  if (key === PULLI || SIGNS.includes(key)) return plain && last.length === 1 ? [...typed.slice(0, -1), last + key] : typed;
  return typed;
}
