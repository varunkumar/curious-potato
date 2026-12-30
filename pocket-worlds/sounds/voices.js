// People and big animals. A buzz from the throat goes through the resonances of a mouth.
import { SR, TAU, seconds, rand, pick, clamp, line, filter, add, shape, drive, peak, rms, mix, loop, burst } from './dsp.js';

const VOWELS = {
  a: [760, 1200, 2500, 3500], e: [500, 1850, 2500, 3500], i: [300, 2250, 3000, 3600], o: [500, 880, 2450, 3400],
  u: [330, 850, 2250, 3300], A: [680, 1700, 2500, 3500], x: [500, 1450, 2450, 3450], m: [260, 1000, 2100, 3100],
};
const HISS = { s: [5500, 1.5, 0.3], c: [3300, 1.6, 0.6], h: [1300, 0.6, 0.35], t: [4200, 1.2, 0.5], k: [1900, 1.4, 0.5], p: [900, 0.8, 0.4], z: [5000, 1.5, 0.25] };
const STOPS = 'tkpc';

// `text` is a list of [consonant, vowel, seconds, pitch]. The pitch slides from one part to the next.
// size: 1 man, 1.17 woman, 1.38 child. effort: 0 quiet talk, 1 shout.
export function say(text, { size = 1, effort = 0.4, breath = 0.05, rough = 0.02 } = {}) {
  const lead = 0.05, pitch = [], mouth = [], loud = [[0, 0]], hiss = [];
  let t = lead;
  for (const [c, v, length, f] of text) {
    const gap = STOPS.includes(c) && c ? 0.045 : 0;
    if (gap) loud.push([t, 0.04]);
    if (HISS[c]) hiss.push([c, t + gap * 0.5]);
    t += gap;
    const open = c === 's' || c === 'h' ? 0.08 : 0.03;
    mouth.push([t, c === 'm' || c === 'n' ? 'm' : v], [t + open + 0.03, v], [t + length - 0.03, v]);
    pitch.push([t, f * 0.96], [t + length * 0.4, f]);
    loud.push([t + 0.004, c === 'm' || c === 'n' ? 0.4 : 0.15], [t + open, 1], [t + length * 0.75, 0.85], [t + length, 0.35]);
    t += length;
  }
  loud.push([t + 0.06, 0]);
  const out = seconds(t + 0.1), n = 4, y1 = new Float64Array(n), y2 = new Float64Array(n), c1 = new Float64Array(n), c2 = new Float64Array(n);
  const wide = [80, 100, 150, 220], strong = [1, 0.35 + effort * 0.5, 0.18 + effort * 0.4, 0.1 + effort * 0.25], shut = 0.62 - effort * 0.2;
  let phase = 0, f0 = 100, amp = 0, wobble = 0, last = 0;
  for (let i = 0; i < out.length; i++) {
    const now = i / SR;
    if (i % 32 === 0) {
      wobble = wobble * 0.9 + rand(-1, 1) * rough;
      f0 = line(pitch, now) * (1 + wobble + 0.012 * Math.sin(TAU * 5.2 * now)); amp = line(loud, now);
      let k = mouth.findIndex(([at]) => at > now); if (k < 0) k = mouth.length;
      const [ta, va] = mouth[Math.max(0, k - 1)], [tb, vb] = mouth[Math.min(mouth.length - 1, k)], m = tb > ta ? clamp((now - ta) / (tb - ta)) : 0;
      for (let j = 0; j < n; j++) {
        const f = (VOWELS[va][j] * (1 - m) + VOWELS[vb][j] * m) * size, r = Math.exp(-Math.PI * wide[j] * size / SR);
        c1[j] = 2 * r * Math.cos(TAU * Math.min(f, SR * 0.45) / SR); c2[j] = -r * r;
      }
    }
    phase = (phase + f0 / SR) % 1;
    const flow = phase < shut ? Math.sin(Math.PI * phase / shut) ** 2 * (0.4 + phase / shut) : 0; // the air through the throat
    const x = (flow - last) * 9 + breath * rand(-1, 1) * (0.3 + flow); last = flow;
    let sum = 0;
    for (let j = 0; j < n; j++) { const y = x * 0.08 + c1[j] * y1[j] + c2[j] * y2[j]; y2[j] = y1[j]; y1[j] = y; sum += (j % 2 ? -1 : 1) * y * strong[j]; }
    out[i] = sum * amp;
  }
  peak(out);
  for (const [c, at] of hiss) { const [f, q, level] = HISS[c], long = 'szh'.includes(c) ? 0.1 : c === 'c' ? 0.07 : 0.025; add(out, peak(burst(long * 3, f, q, long * 0.6, long * 0.2)), at, level * 0.6); }
  return peak(out);
}

const person = () => pick([{ size: 1, f: rand(105, 150) }, { size: 1, f: rand(110, 165) }, { size: 1.17, f: rand(190, 250) }, { size: 1.17, f: rand(200, 260) }, { size: 1.36, f: rand(270, 340) }]);
function phrase({ size, f }, effort = rand(0.2, 0.6)) {
  const count = Math.floor(rand(4, 11)), text = [], lift = rand(1.05, 1.35), end = pick([0.8, 0.85, 1.25]);
  for (let i = 0; i < count; i++) {
    const k = i / count, stress = Math.random() < 0.35;
    text.push([pick(['', 't', 'k', 'm', 'n', 'l', 'p', 's', 'c', 'r', 'v', 'n']), pick('aaaeioux'), rand(0.075, 0.13) * (stress ? 1.7 : 1), f * (lift + (end - lift) * k) * (stress ? 1.13 : rand(0.95, 1.05))]);
  }
  return say(text, { size, effort });
}
// Many people talk at the same time. Each one talks, waits, and talks again.
export function babble(length = 7, people = 9, child = false) {
  const out = seconds(length + 0.8);
  for (let p = 0; p < people; p++) {
    const who = child ? { size: rand(1.32, 1.45), f: rand(280, 380) } : person(), near = rand(0.25, 1) ** 1.5;
    for (let t = rand(-1.5, 1); t < length + 0.6;) { const words = phrase(who, child ? rand(0.5, 0.9) : undefined); add(out, words, t, near); t += words.length / SR + rand(0.15, child ? 2.5 : 1.3); }
  }
  return rms(loop(filter(out, 'high', 160), 0.8), 0.12);
}

const group = (length, count, make) => { // the same shout from many mouths, not quite together
  const out = seconds(length);
  for (let i = 0; i < count; i++) add(out, make(i), Math.abs(rand(-0.1, 0.13)), rand(0.4, 1));
  return peak(drive(peak(out), 1.4));
};
const kid = () => ({ size: rand(1.22, 1.42), f: rand(300, 430) });
export const appeal = () => group(2, 9, () => { // "howzat!"
  const { size, f } = Math.random() < 0.4 ? { size: 1.04, f: rand(210, 270) } : kid(), long = rand(0.55, 0.85);
  return say([['h', 'a', 0.17, f * 0.9], ['', 'u', 0.09, f], ['z', 'A', long * 0.4, f * 1.35], ['', 'A', long * 0.6, f * 1.12], ['t', 'x', 0.03, f * 0.8]], { size, effort: 1, rough: 0.05, breath: 0.1 });
});
export function clapping(length, rate, level = (t) => Math.min(1, t * 4) * Math.min(1, (length - t) / 1.2)) {
  const out = seconds(length);
  for (let i = 0; i < length * rate; i++) { const t = rand(0, length - 0.1); add(out, burst(0.05, rand(900, 2300), 1.4, rand(0.006, 0.013)), t, rand(0.2, 1) * Math.max(0, level(t))); }
  return peak(out);
}
export const cheer = () => {
  const yell = group(2.9, 13, () => {
    const { size, f } = kid(), long = rand(0.8, 1.7);
    return Math.random() < 0.6
      ? say([['', 'i', 0.12, f], ['', 'e', long * 0.5, f * 1.3], ['', 'A', long * 0.5, f * 1.05]], { size, effort: 1, rough: 0.05, breath: 0.12 })
      : say([['', 'o', 0.14, f], ['', 'o', long, f * 1.35], ['', 'u', 0.2, f * 0.9]], { size, effort: 0.9, rough: 0.04, breath: 0.1 });
  });
  const out = mix(3.2, [yell, 0.9], [clapping(3.1, 45), 0.5]);
  add(out, wolfWhistle(), 0.7, 0.16);
  return peak(out);
};
export function wolfWhistle() { // two fingers in the mouth
  const out = seconds(0.8); let phase = 0;
  for (let i = 0; i < out.length; i++) { const t = i / SR; phase += line([[0, 1500], [0.2, 2700], [0.32, 2500], [0.36, 1700], [0.5, 2500], [0.75, 1400]], t) / SR; out[i] = (Math.sin(TAU * phase) + rand(-0.12, 0.12)) * line([[0, 0], [0.04, 1], [0.3, 0.9], [0.34, 0.1], [0.4, 1], [0.6, 0.8], [0.78, 0]], t); }
  return out;
}
export const hey = () => group(0.7, 11, () => { const f = rand(130, 190); return say([['h', 'e', 0.13, f * 1.2], ['', 'i', 0.12, f * 0.9]], { size: rand(0.96, 1.1), effort: 1, rough: 0.07, breath: 0.14 }); });
export const kidShout = () => { const { size, f } = kid(); return say(pick([[['', 'e', 0.3, f * 1.2]], [['', 'a', 0.13, f], ['n', 'a', 0.34, f * 1.25]], [['p', 'o', 0.13, f * 1.2], ['', 'u', 0.1, f], ['d', 'a', 0.3, f * 1.1]], [['', 'i', 0.1, f], ['', 'e', 0.32, f * 1.4]]]), { size, effort: 0.95, rough: 0.03 }); };
export const vendor = () => { // a sung sales call: a held note, then a fall
  const f = rand(165, 215), o = { size: rand(0.98, 1.08), effort: 0.9, rough: 0.02 };
  return say(pick([
    [['c', 'a', 0.16, f], ['', 'i', 0.1, f * 1.12], ['c', 'a', 0.55, f * 1.33], ['', 'i', 0.35, f * 1.12]],
    [['s', 'u', 0.15, f * 1.1], ['d', 'a', 0.2, f * 1.3], ['s', 'u', 0.13, f * 1.3], ['d', 'a', 0.6, f * 1.45], ['', 'a', 0.3, f * 1.1]],
    [['v', 'a', 0.18, f * 1.2], ['n', 'a', 0.14, f * 1.2], ['v', 'a', 0.5, f * 1.5], ['', 'o', 0.35, f * 1.2]],
  ]), o);
};

// Rough throat for a big animal: slow, uneven pulses and a lot of air.
function throat(length, pitch, formants, level, { rough = 0.25, air = 0.5, flutter = 0 }) {
  const buzz = seconds(length);
  let phase = 0, odd = 1, k = 1;
  for (let i = 0; i < buzz.length; i++) {
    const t = i / SR;
    phase += line(pitch, t) * k / SR;
    if (phase >= 1) { phase -= 1; odd = odd > 0.8 ? rand(0.4, 0.8) : 1; k = 1 + rand(-rough, rough); }
    const open = Math.exp(-phase * 5);
    buzz[i] = (open * 2 - 0.5) * odd + rand(-1, 1) * air * (0.25 + open);
  }
  const out = seconds(length);
  for (const [points, q, gain] of formants) { // the mouth opens, then closes
    const b = moving(buzz, points, q);
    add(out, b, 0, gain);
  }
  return shape(out, (t) => line(level, t) * (1 - flutter * (0.5 + 0.5 * Math.sin(TAU * 23 * t))));
}
function moving(x, points, q) { // a band filter with a moving pitch
  const out = new Float32Array(x.length); let low = 0, band = 0, f = 0;
  for (let i = 0; i < x.length; i++) {
    if (i % 32 === 0) f = 2 * Math.sin(Math.PI * Math.min(line(points, i / SR), SR / 7) / SR);
    low += f * band; const high = x[i] - low - band / q; band += f * high; out[i] = band / q;
  }
  return out;
}
export const monkey = () => { // quick "oo-oo-aa" calls that rise
  const out = seconds(2.2); let t = 0;
  for (let i = 0; i < 7; i++) { const f = 330 + i * 45 + rand(-20, 20); add(out, say([['h', i > 4 ? 'a' : 'u', 0.1 + i * 0.012, f], ['', i > 4 ? 'a' : 'o', 0.06, f * 1.3]], { size: 1.5, effort: 0.7, breath: 0.25, rough: 0.05 }), t, 0.4 + i * 0.1); t += 0.27 - i * 0.012; }
  return peak(out);
};
export const cow = () => peak(filter(say([['m', 'u', 0.5, 118], ['', 'o', 0.7, 150], ['', 'a', 0.5, 120]], { size: 0.62, effort: 0.7, breath: 0.12, rough: 0.05 }), 'low', 2200));
export const dog = () => { const out = seconds(1.1), f = rand(300, 380); for (let i = 0; i < pick([2, 3]); i++) add(out, say([['h', 'a', 0.07, f * 1.3], ['', 'o', 0.06, f * 0.7]], { size: 1.15, effort: 1, breath: 0.3, rough: 0.12 }), i * 0.33, rand(0.7, 1)); return peak(drive(out, 1.6)); };
