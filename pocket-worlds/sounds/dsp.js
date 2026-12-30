// Tools that make samples. They need no browser, so a test can run them.
export const SR = 32000;
export const TAU = Math.PI * 2;
export const seconds = (s) => new Float32Array(Math.max(1, Math.round(s * SR)));
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Reads a line of points [[time, value], ...] at time t.
export function line(points, t) {
  if (t <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [t1, v1] = points[i];
    if (t < t1) { const [t0, v0] = points[i - 1]; return v0 + (v1 - v0) * (t - t0) / (t1 - t0); }
  }
  return points.at(-1)[1];
}

export function white(length) {
  const out = seconds(length);
  for (let i = 0; i < out.length; i++) out[i] = Math.random() * 2 - 1;
  return out;
}

// A standard two pole filter over the full sample.
export function filter(x, type, freq, q = 0.7) {
  const w = TAU * Math.min(freq, SR * 0.48) / SR, cos = Math.cos(w), a = Math.sin(w) / (2 * q), a0 = 1 + a;
  const mid = type === 'low' ? 1 - cos : type === 'high' ? -(1 + cos) : 0;
  const b0 = (type === 'band' ? a : Math.abs(mid) / 2) / a0, b1 = mid / a0, b2 = (type === 'band' ? -a : Math.abs(mid) / 2) / a0;
  const a1 = -2 * cos / a0, a2 = (1 - a) / a0, out = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const y = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = y; out[i] = y;
  }
  return out;
}

// Adds `from` to `to` at a time, at a level.
export function add(to, from, at = 0, level = 1) {
  const start = Math.round(at * SR), end = Math.min(from.length, to.length - start);
  for (let i = Math.max(0, -start); i < end; i++) to[start + i] += from[i] * level;
  return to;
}
export function shape(x, level) { // level(t) for each sample
  for (let i = 0; i < x.length; i++) x[i] *= level(i / SR);
  return x;
}
export function drive(x, amount) { // soft clipping makes more overtones
  for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * amount);
  return x;
}
export function peak(x, to = 1) {
  let top = 1e-9;
  for (const v of x) top = Math.max(top, Math.abs(v));
  for (let i = 0; i < x.length; i++) x[i] *= to / top;
  return x;
}
export function rms(x, to) { // sets the mean level, for sounds with no end
  let sum = 0;
  for (const v of x) sum += v * v;
  const k = to / Math.sqrt(sum / x.length + 1e-12);
  for (let i = 0; i < x.length; i++) x[i] *= k;
  return x;
}
export const mix = (length, ...parts) => {
  const out = seconds(length);
  for (const [x, level = 1, at = 0] of parts) add(out, x, at, level);
  return out;
};
// The end fades into the start, so the loop has no click.
export function loop(x, fade = 0.5) {
  const n = Math.round(fade * SR), out = x.slice(0, x.length - n);
  for (let i = 0; i < n; i++) { const k = i / n; out[i] = x[i] * Math.sqrt(k) + x[out.length + i] * Math.sqrt(1 - k); }
  return out;
}

// Struck things: partials [frequency, level, decay time].
export function struck(length, partials, attack = 0.001) {
  const out = seconds(length);
  for (const [f, level, decay] of partials) {
    const phase = Math.random() * 0.4;
    for (let i = 0; i < out.length; i++) { const t = i / SR; out[i] += Math.sin(TAU * f * t + phase) * level * Math.exp(-t / decay) * Math.min(1, t / attack); }
  }
  return out;
}
// A tone that follows a line of pitches and a line of levels. `wave` gets the phase in turns.
export const sine = (p) => Math.sin(TAU * p);
export const saw = (p) => 2 * (p % 1) - 1;
export function sweep(length, pitch, level, { wave = sine, vibrato = 0, rate = 6, breath = 0 } = {}) {
  const out = seconds(length);
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    phase += line(pitch, t) * (1 + vibrato * Math.sin(TAU * rate * t)) / SR;
    out[i] = (wave(phase) + breath * (Math.random() * 2 - 1)) * line(level, t);
  }
  return out;
}
// A short burst of filtered noise.
export const burst = (length, freq, q, decay, attack = 0.001) => shape(filter(white(length), 'band', freq, q), (t) => Math.min(1, t / attack) * Math.exp(-t / decay));
