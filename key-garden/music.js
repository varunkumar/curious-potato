const names = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ');
export const label = n => names[n % 12] + (Math.floor(n / 12) - 1);
export const frequency = n => 440 * 2 ** ((n - 69) / 12);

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
