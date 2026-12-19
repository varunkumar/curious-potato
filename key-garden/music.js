const names = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ');
export const label = n => names[n % 12] + (Math.floor(n / 12) - 1);
export const frequency = n => 440 * 2 ** ((n - 69) / 12);
// 0 for 160 Hz and above, 1 for 50 Hz and below. Small speakers cannot play the low notes.
export const bass = hz => Math.min(1, Math.max(0, (160 - hz) / 110));

export function layout(start, octaves) {
  let whites = 0;
  const count = octaves * 7 + 1;
  return Array.from({ length: octaves * 12 + 1 }, (_, i) => {
    const note = start + i;
    const black = label(note).includes('♯');
    const left = (whites - (black ? 0.32 : 0)) / count;
    if (!black) whites++;
    return { note, black, left, width: (black ? 0.64 : 1) / count };
  });
}

// Find the first clear minimum of the normalized difference (YIN).
export function pitch(samples, rate) {
  const size = samples.length / 2;
  let energy = 0;
  for (let i = 0; i < size; i++) energy += samples[i] ** 2;
  if (energy < size * 0.000016) return null;
  let sum = 0, last = 1, before = 1;
  for (let lag = 1; lag <= Math.min(size, rate / 62); lag++) {
    let diff = 0;
    for (let i = 0; i < size; i += 3) diff += (samples[i] - samples[i + lag]) ** 2;
    sum += diff;
    const value = sum ? diff * lag / sum : 1;
    if (lag > rate / 2200 && last < 0.16 && value > last) {
      const period = lag - 1 + (before - value) / (2 * (before + value - 2 * last));
      const note = Math.round(69 + 12 * Math.log2(rate / period / 440));
      return note >= 36 && note <= 96 ? note : null;
    }
    before = last;
    last = value;
  }
  return null;
}

// Keep each chord in one octave.
export const chords = [[0, 4, 7], [2, 7, 11], [0, 4, 9], [0, 5, 9]];

// Physical positions on a US keyboard. Shift selects the upper registers.
const numbers = '1234567890-=';
const middle = 'AWSEDFTGYHUJ';
const symbols = { '-': 'Minus', '=': 'Equal', ',': 'Comma', '.': 'Period',
  '/': 'Slash', ';': 'Semicolon', "'": 'Quote' };
export const shortcuts = [...numbers + "ZXCVBNM,./;'" + middle + middle + numbers + 'K'].map((key, i) => ({
  key, note: i + 36, shift: i >= 36,
  code: symbols[key] || (/\d/.test(key) ? 'Digit' : 'Key') + key,
}));

export function keyboardNote(code, shift) {
  if (code === 'KeyK' && !shift) return 72;
  return shortcuts.find(s => s.code === code && s.shift === shift)?.note;
}
