// The layers under a tune: chords and a beat. A chart is { style, pickup, chords },
// for example { style: 'waltz', pickup: 1, chords: 'F:3 C:3' }. Lengths are in beats.
import { BEAT, held, pitch } from './song.js';
import { NOTES } from './choir.js';

const METER = { pop: 4, waltz: 3, raga: 4 };
const WORD = /^([A-G])(b|#)?(m?)(7?):([1-9]\d?)$/;
const MAX_WORDS = 100;
const MAX_LENGTH = 32;
const EPS = 1e-6;

const C4 = 261.6256;
const hz = (semitones) => C4 * 2 ** (semitones / 12); // semitones from middle C
const pitchClass = (freq) => ((Math.round(12 * Math.log2(freq / C4)) % 12) + 12) % 12;
const STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// One word of a chart, such as "Am7:4", or null.
function read(word) {
  const match = WORD.exec(word);
  if (!match) return null;
  const [, letter, sign, minor, seventh, length] = match;
  if (Number(length) > MAX_LENGTH) return null;
  const root = (STEPS[letter] + (sign === '#' ? 1 : sign === 'b' ? 11 : 0)) % 12;
  const tones = [0, minor ? 3 : 4, 7, ...(seventh ? [10] : [])];
  return { root, tones, length: Number(length) };
}

const words = (chords) => chords.split(' ').filter(Boolean);

export function cleanBacking(chart) {
  if (!chart || !Object.hasOwn(METER, chart.style)) return null;
  const { style, pickup, chords = '' } = chart;
  if (typeof chords !== 'string' || words(chords).length > MAX_WORDS || !words(chords).every(read)) return null;
  return { style, pickup: Number.isInteger(pickup) && pickup >= 0 && pickup < METER[style] ? pickup : 0, chords };
}

// The chords that a tune with no chart can get, in the order of preference.
const CHOICES = ['C', 'G', 'F', 'Am', 'Dm', 'Em'].map((name) => [name, read(`${name}:1`)]);

function chordNames(notes, origin, meter) {
  const bars = [];
  for (const entry of notes) {
    const beat = Math.floor((entry.t - origin) / BEAT + EPS);
    if (beat < 0) continue;
    // The first beat of a bar counts twice.
    const weight = (entry.beats ?? 1) * (beat % meter === 0 ? 2 : 1);
    (bars[Math.floor(beat / meter)] ??= []).push([pitchClass(pitch(entry, NOTES)), weight]);
  }
  let last = 'C';
  return Array.from(bars, (bar) => {
    if (!bar) return last;
    let best = 0;
    for (const [name, { root, tones }] of CHOICES) {
      const score = bar.reduce((sum, [pc, weight]) => sum + (tones.includes((pc - root + 12) % 12) ? weight : 0), 0);
      if (score > best) [best, last] = [score, name];
    }
    return last;
  });
}

// One chord for each bar, from the first note.
export const autoChords = (notes, meter = 4) =>
  chordNames(notes, notes[0]?.t ?? 0, meter).map((name) => `${name}:${meter}`).join(' ');

// The chord of each beat. `starts` is true where a chord begins.
function spread(list) {
  return list.flatMap((chord) =>
    Array.from({ length: chord.length }, (_, i) => ({ ...chord, starts: i === 0, left: chord.length - i })));
}

// All the backing sounds of a tune, in time order.
export function backingEvents(notes, chart) {
  if (!notes.length) return [];
  const style = chart?.style ?? 'pop';
  const meter = METER[style];
  const origin = notes[0].t + (chart?.pickup ?? 0) * BEAT;
  const end = Math.max(...notes.map((entry) => entry.t + held(entry)));
  const events = [];
  const add = (beat, inst, layer, freq, length = 1) => {
    const t = origin + beat * BEAT;
    if (t <= end + EPS) {
      events.push({ t, inst, layer, freq, ...(length > 1 && { extra: (length - 1) * BEAT }) });
    }
  };
  const count = Math.floor((end - origin) / BEAT + EPS) + 1;

  if (style === 'raga') {
    const DRONE = [-5, 0, 0, -12]; // Pa, Sa, Sa and the low Sa
    const BOLS = [-12, 0, 0, -12]; // the deep and the high side of the tabla
    for (let beat = 0; beat < count; beat++) {
      add(beat, 'tanpura', 'chords', hz(DRONE[beat % meter]), 2);
      add(beat, 'tabla', 'beat', hz(BOLS[beat % meter]));
      if (beat % meter === 1 || beat % meter === 2) add(beat + 0.5, 'tabla', 'beat', hz(0));
    }
    return events.sort((a, b) => a.t - b.t);
  }

  // The chart, and then chords that fit the notes after the end of the chart.
  const chords = spread(words(chart?.chords ?? '').map(read));
  if (chords.length < count) {
    const fitted = chordNames(notes, origin, meter).map((name) => ({ ...read(`${name}:1`), length: meter }));
    chords.push(...spread(fitted).slice(chords.length));
  }

  for (let beat = 0; beat < count; beat++) {
    const place = beat % meter;
    const chord = chords[beat] ?? chords.at(-1);
    if (chord) {
      const { root, tones } = chord;
      if (place === 0 || chord.starts) {
        const length = Math.min(meter - place, chord.left);
        for (const tone of tones) add(beat, 'strings', 'chords', hz(root - 12 + tone), length);
      }
      if (meter === 3 ? place > 0 : place % 2 === 1) {
        for (const tone of tones) add(beat, 'guitar', 'chords', hz(root + tone));
      }
      if (place === 0) add(beat, 'bass', 'chords', hz(root - 24));
      else if (meter === 4 && place === 2) add(beat, 'bass', 'chords', hz(root - 24 + 7));
    }
    if (place === 0 || (meter === 4 && place === 2)) add(beat, 'kick', 'beat', 55);
    else add(beat, 'snare', 'beat', 180);
    add(beat, 'hat', 'beat', 1000);
    add(beat + 0.5, 'hat', 'beat', 1000);
  }
  return events.sort((a, b) => a.t - b.t);
}
