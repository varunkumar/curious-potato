// Water, weather, birds and insects.
import { SR, TAU, seconds, rand, pick, line, white, filter, add, shape, peak, rms, mix, loop, burst, struck, sweep, sine } from './dsp.js';

// One drop in water: a small bubble that rings and rises in pitch.
const bubble = (f, decay = 0.012, rise = 1.25) => sweep(decay * 6, [[0, f], [decay * 6, f * rise]], [[0, 0], [0.0008, 1], [decay, 0.37], [decay * 3, 0.05], [decay * 6, 0]]);
const slow = (x, depth, ...rates) => { const phase = rates.map(() => rand(0, TAU)); return shape(x, (t) => 1 - depth * (0.5 + 0.5 * rates.reduce((s, r, i) => s + Math.sin(TAU * r * t + phase[i]), 0) / rates.length)); };

// Rain is thousands of drops: a soft far wash, many small ticks near you, and some fat drops on a roof.
export function rain(length = 8) {
  const long = length + 0.6, out = seconds(long), wash = white(long);
  add(out, slow(filter(filter(wash, 'high', 500, 0.5), 'low', 5200, 0.5), 0.3, 0.13, 0.31), 0, 0.17);
  add(out, filter(filter(wash, 'low', 700, 0.5), 'high', 150, 0.5), 0, 0.14);
  const ticks = Array.from({ length: 24 }, () => peak(burst(0.02, rand(1800, 8000), rand(0.8, 2.5), rand(0.0012, 0.004), 0.0002)));
  for (let i = 0; i < long * 420; i++) add(out, pick(ticks), rand(0, long), 0.03 + 0.4 * Math.random() ** 7);
  const plips = Array.from({ length: 16 }, () => bubble(rand(1300, 4200), rand(0.004, 0.011)));
  for (let i = 0; i < long * 45; i++) add(out, pick(plips), rand(0, long), 0.02 + 0.16 * Math.random() ** 4);
  const taps = Array.from({ length: 10 }, () => mix(0.08, [struck(0.08, [[rand(240, 420), 1, 0.014], [rand(600, 1100), 0.5, 0.008]])], [burst(0.03, 2400, 1, 0.003), 0.8]));
  for (let i = 0; i < long * 13; i++) add(out, pick(taps), rand(0, long), rand(0.04, 0.2));
  return rms(loop(out, 0.6), 0.12);
}
export function thunder() {
  const out = filter(white(6), 'low', 130, 0.6), crack = filter(white(6), 'band', 420, 0.5), hits = Array.from({ length: 9 }, () => [rand(0, 2.6), rand(0.3, 1), rand(0.3, 0.9)]);
  const level = (t) => hits.reduce((s, [at, l, d]) => s + (t > at ? l * Math.min(1, (t - at) / 0.05) * Math.exp(-(t - at) / d) : 0), 0) * Math.min(1, (6 - t) / 2);
  return peak(mix(6, [shape(out, level), 1.6], [shape(crack, (t) => level(t) * Math.exp(-t)), 0.4]));
}
export const splash = () => {
  const out = mix(1.1, [burst(1.1, 900, 0.5, 0.13, 0.006), 1], [burst(1.1, 3400, 0.6, 0.2, 0.03), 0.5], [bubble(210, 0.05, 1.7), 0.7, 0.02]);
  for (let i = 0; i < 34; i++) add(out, bubble(rand(500, 2600), rand(0.006, 0.02)), 0.05 + rand(0, 1) ** 1.7 * 0.85, rand(0.04, 0.22));
  return peak(out);
};
export const stroke = () => { // the blade goes in, pulls the water, and drips
  const pull = shape(filter(white(1.5), 'band', 480, 0.7), (t) => line([[0, 0], [0.05, 0.7], [0.14, 0.35], [0.4, 0.8], [0.8, 0.2], [1.1, 0]], t));
  const out = mix(1.5, [pull, 0.9], [bubble(240, 0.045, 1.6), 0.5, 0.01], [struck(0.15, [[190, 1, 0.03], [410, 0.4, 0.015]]), 0.35]);
  for (let i = 0; i < 16; i++) add(out, bubble(rand(300, 1100), rand(0.01, 0.028), 1.5), rand(0.05, 0.7), rand(0.05, 0.22));
  for (let i = 0; i < 7; i++) add(out, bubble(rand(1000, 2400), rand(0.008, 0.018)), 0.85 + i * rand(0.05, 0.09), rand(0.05, 0.13));
  return peak(out);
};
// Small waves against wood: each one is a soft rush and some bubbles.
export function lapping(length = 9) {
  const long = length + 0.8, out = seconds(long);
  add(out, slow(filter(white(long), 'band', 330, 0.5), 0.7, 0.21, 0.37), 0, 0.16);
  for (let t = 0; t < long; t += rand(0.35, 1.1)) {
    const f = rand(280, 620), size = rand(0.4, 1);
    add(out, shape(filter(white(0.7), 'band', f, 0.9), (s) => Math.sin(Math.PI * Math.min(1, s / 0.7)) ** 2), t, 0.5 * size);
    for (let i = 0; i < 9 * size; i++) add(out, bubble(rand(260, 1000), rand(0.012, 0.03), 1.45), t + rand(0.05, 0.6), rand(0.04, 0.2) * size);
  }
  return rms(loop(out, 0.8), 0.1);
}
export const wind = (length = 9) => rms(loop(mix(length + 1, [slow(filter(white(length + 1), 'band', 260, 0.6), 0.75, 0.11, 0.23), 1], [slow(filter(white(length + 1), 'band', 620, 1.4), 0.9, 0.17, 0.4), 0.45], [slow(filter(white(length + 1), 'high', 2600), 0.9, 0.2, 0.33), 0.06]), 1), 0.1);
export function waterfall(length = 7) {
  const long = length + 0.7, out = mix(long, [filter(white(long), 'band', 480, 0.4), 1], [slow(filter(white(long), 'band', 1700, 0.5), 0.3, 0.7, 1.9), 0.5], [slow(filter(white(long), 'high', 3800), 0.4, 0.9, 2.3), 0.15]);
  const drops = Array.from({ length: 24 }, () => bubble(rand(350, 1500), rand(0.006, 0.02)));
  for (let i = 0; i < long * 60; i++) add(out, pick(drops), rand(0, long), rand(0.03, 0.2));
  return rms(loop(out, 0.7), 0.1);
}

// Insects. A cricket is a fast group of clicks at one pitch. A cicada is a long dry buzz.
export function insects(length = 9, night = false) {
  const long = length + 0.6, out = seconds(long);
  const singers = night ? [[4300, 3, 28, 0.9], [3900, 4, 24, 0.7], [4800, 2, 33, 1.3], [5300, 3, 36, 0.6]] : [[4500, 3, 30, 0.8], [5600, 5, 42, 1.4]];
  for (const [f, count, rate, every] of singers) {
    const level = rand(0.1, 0.24);
    const chirp = seconds(count / rate + 0.02);
    for (let i = 0; i < count; i++) add(chirp, sweep(0.8 / rate, [[0, f * 0.99], [0.8 / rate, f]], [[0, 0], [0.3 / rate, 1], [0.8 / rate, 0]]), i / rate);
    for (let t = rand(0, 0.5); t < long; t += every * rand(0.93, 1.07)) add(out, chirp, t, level * rand(0.8, 1));
  }
  if (!night) {
    const buzz = filter(white(long), 'band', 5200, 6), p = rand(0, 6);
    shape(buzz, (t) => (0.5 + 0.5 * Math.sin(TAU * 78 * t)) ** 2 * (0.25 + 0.75 * Math.max(0, Math.sin(TAU * 0.09 * t + p))));
    add(out, buzz, 0, 0.5);
  }
  return rms(loop(out, 0.6), 0.06);
}
export function leaves(length = 8) { return rms(loop(slow(filter(filter(white(length + 1), 'high', 1100, 0.5), 'low', 5000, 0.5), 0.85, 0.12, 0.29, 0.47), 1), 0.08); }

// Birds. Each kind has its own tune.
const note = (f0, f1, t, bend = 1) => sweep(t, [[0, f0], [t / 2, (f0 + f1) / 2 * bend], [t, f1]], [[0, 0], [t * 0.15, 1], [t * 0.7, 0.8], [t, 0]], { wave: (p) => sine(p) + 0.12 * sine(2 * p), breath: 0.02 });
const tune = (length, notes) => { const out = seconds(length); for (const [at, f0, f1, t, level = 1, bend = 1] of notes) add(out, note(f0, f1, t, bend), at, level); return peak(out); };
export const BIRDS = {
  sparrow: () => tune(0.9, Array.from({ length: Math.floor(rand(2, 6)) }, (_, i) => [i * rand(0.13, 0.16), rand(3300, 4300), rand(2700, 3500), rand(0.05, 0.09), rand(0.6, 1), 1.15])),
  bulbul: () => { const f = rand(1900, 2300); return tune(1, [[0, f, f * 1.15, 0.12], [0.16, f * 1.3, f * 1.1, 0.1], [0.3, f * 1.05, f * 1.4, 0.14], [0.48, f * 1.45, f, 0.22]]); },
  koel: () => { const f = rand(820, 920); return tune(3.6, Array.from({ length: 4 }, (_, i) => [[i * 0.85, f * (1 + i * 0.07), f * (1.12 + i * 0.07), 0.16, 0.4 + i * 0.18], [i * 0.85 + 0.2, f * (1.2 + i * 0.07), f * (1.55 + i * 0.08), 0.42, 0.4 + i * 0.18, 1.06]]).flat()); },
  warbler: () => tune(1.6, Array.from({ length: 12 }, (_, i) => { const f = rand(2600, 4600); return [i * 0.11, f, f * rand(0.75, 1.3), 0.08, rand(0.5, 1)]; })),
  cuckoo: () => tune(1.1, [[0, 690, 680, 0.24], [0.4, 550, 535, 0.34]]),
  dove: () => tune(2.2, [[0, 480, 500, 0.2, 0.7], [0.3, 520, 490, 0.5], [0.95, 480, 470, 0.25, 0.7], [1.3, 480, 465, 0.3, 0.7]]),
};
// Rough bird voices: a buzz through a beak.
const caw = (length, pitch, f1, f2, level) => { const x = sweep(length, pitch, level, { wave: (p) => (p % 1 < 0.25 ? 1 : -0.33) * (0.75 + 0.25 * sine(p / 2)), breath: 0.35, vibrato: 0.02, rate: 31 }); return peak(mix(length, [filter(x, 'band', f1, 2.2), 1], [filter(x, 'band', f2, 2.5), 0.8])); };
export const crow = () => { const out = seconds(1.6), n = pick([2, 3]); for (let i = 0; i < n; i++) add(out, caw(0.34, [[0, 430], [0.08, 540], [0.34, 420]], 1250, 2300, [[0, 0], [0.03, 1], [0.24, 0.8], [0.34, 0]]), i * 0.48, rand(0.8, 1)); return out; };
export const parrots = () => { const out = seconds(1.8); for (let i = 0; i < 8; i++) { const f = rand(1500, 2100); add(out, caw(0.14, [[0, f], [0.05, f * 1.35], [0.14, f * 0.9]], 2900, 4300, [[0, 0], [0.01, 1], [0.1, 0.8], [0.14, 0]]), i * 0.18 + rand(0, 0.08), rand(0.4, 1)); } return peak(out); };
export const frog = () => { // a dry croak: quick knocks in a hollow body
  const out = seconds(1.5), f = rand(420, 760), rate = rand(26, 40), calls = pick([1, 2, 3]);
  for (let c = 0; c < calls; c++) for (let i = 0; i < 9; i++) add(out, struck(0.05, [[f, 1, 0.009], [f * 2.3, 0.6, 0.006], [f * 3.9, 0.2, 0.004]]), c * 0.45 + i / rate, Math.sin(Math.PI * (i + 1) / 10));
  return peak(out);
};
export const deer = () => peak(sweep(0.35, [[0, 700], [0.06, 1300], [0.3, 750]], [[0, 0], [0.02, 1], [0.15, 0.7], [0.35, 0]], { wave: (p) => Math.tanh(3 * sine(p)), breath: 0.3 }));
export const flock = () => { const out = seconds(3.4); for (let i = 0; i < 11; i++) add(out, pick([BIRDS.sparrow, BIRDS.bulbul, BIRDS.warbler, parrots])(), rand(0, 2), rand(0.25, 0.8)); return peak(out); };
