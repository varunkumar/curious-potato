// Engines, horns, trains, bats and other made things.
import { SR, TAU, seconds, rand, pick, clamp, line, white, filter, add, shape, drive, peak, rms, mix, loop, burst, struck, sweep, sine } from './dsp.js';

// An engine is a train of exhaust pulses. Each scene engine has its idle rate, its gears and its pulse sound.
// gears: [speed at the start, speed at the end]. In each gear the rate climbs from `low` to `high` pulses in one second.
export const ENGINES = {
  // One cylinder, two strokes: one pulse in each turn. It misses beats at idle, and that makes the putter.
  auto: { pulse: 'autoPulse', idle: 15.5, low: 27, high: 58, gears: [[0, 0.3], [0.3, 0.62], [0.62, 1.25], [1.25, 2.6]], jitter: 0.035, miss: 0.16, lope: 0.4, pickup: 1.1, cut: 105, body: [[210, 4, 1.6], [480, 7, 2], [1250, 10, 1.5], [2700, 8, 1.5]], dull: 2800, bright: 6500 },
  scooter: { pulse: 'scooterPulse', idle: 13, low: 30, high: 46, gears: [[0, 2.6]], jitter: 0.02, miss: 0.02, lope: 0.12, pickup: 0.9, cut: 85, body: [[170, 3, 1.2], [360, 6, 1.8], [980, 7, 1.4]], dull: 1600, bright: 4000 },
  jeep: { pulse: 'dieselPulse', idle: 24, low: 34, high: 62, gears: [[0, 0.4], [0.4, 0.9], [0.9, 2.6]], jitter: 0.02, miss: 0, lope: 0.3, pickup: 1.3, cut: 75, body: [[110, 3, 1.2], [270, 6, 1.5], [850, 7, 1.4]], dull: 1500, bright: 3400 },
  convoy: { pulse: 'v8Pulse', idle: 27, low: 34, high: 60, gears: [[0, 1.1], [1.1, 2.6]], jitter: 0.05, miss: 0, lope: 0.45, pickup: 1.2, cut: 60, body: [[95, 4, 1.1], [220, 6, 1.4], [700, 6, 1.4]], dull: 1100, bright: 2800 },
};
export const newRevs = () => ({ v: 0, gear: 0, hz: 0, load: 0, shift: 0 });
// Moves an engine on by dt. The speed climbs slowly, and the rate drops at each gear change.
export function rev(state, dt, { speed, strain = 0 }, e) {
  const s = { ...state };
  s.v += (speed - s.v) * (1 - Math.exp(-dt / (speed > s.v ? e.pickup : e.pickup * 0.6)));
  let gear = e.gears.findIndex(([, end]) => s.v < end * (speed < s.v ? 0.92 : 1));
  if (gear < 0) gear = e.gears.length - 1;
  if (gear !== s.gear && s.v > 0.06) s.shift = 0.22;
  s.gear = gear;
  s.shift = Math.max(0, s.shift - dt);
  const [from, to] = e.gears[gear], turning = s.v > 0.04 || speed > 0;
  const want = !turning ? e.idle : Math.max(e.idle, e.low * (gear ? 1 : 0.8) + (e.high - e.low) * clamp((s.v - from) / (to - from))) * (1 + strain * 0.35);
  const pull = !turning ? 0 : s.shift ? 0.12 : clamp(0.5 + (speed - s.v) * 0.9 + strain * 0.5, 0.15, 1);
  s.hz = s.hz ? s.hz + (want - s.hz) * (1 - Math.exp(-dt / 0.13)) : want;
  s.load += (pull - s.load) * (1 - Math.exp(-dt / 0.08));
  return s;
}

const thump = (length, tones, crack, f, q) => mix(length, [struck(length, tones, 0.0008)], [burst(length, f, q, crack, 0.0004), 1.5]);
export const autoPulse = () => { // a sharp pop, then a hollow tin box
  const k = rand(0.95, 1.05);
  return peak(drive(peak(mix(0.075, [thump(0.075, [[98 * k, 1, 0.013], [205 * k, 0.9, 0.011], [435 * k, 0.55, 0.008], [910 * k, 0.3, 0.005]], 0.0035, 1500, 0.6)], [burst(0.05, 2900, 3, 0.006), 0.35, 0.002], [struck(0.03, [[1840 * k, 0.2, 0.006]]), 0.5, 0.005])), 1.8));
};
export const scooterPulse = () => { const k = rand(0.97, 1.03); return peak(thump(0.08, [[82 * k, 1, 0.016], [170 * k, 0.7, 0.012], [360 * k, 0.3, 0.008]], 0.004, 900, 0.6)); };
export const dieselPulse = () => { const k = rand(0.96, 1.04); return peak(mix(0.1, [thump(0.1, [[62 * k, 1, 0.022], [128 * k, 0.8, 0.014], [270 * k, 0.4, 0.008]], 0.004, 700, 0.7)], [struck(0.03, [[1500 * k, 0.3, 0.004], [2350 * k, 0.2, 0.003]]), 0.5])); };
export const v8Pulse = () => { const k = rand(0.9, 1.1); return peak(drive(thump(0.12, [[52 * k, 1, 0.03], [104 * k, 0.8, 0.02], [215 * k, 0.4, 0.01]], 0.006, 500, 0.6), 1.6)); };

// A vehicle that goes past: it gets louder, and the pitch falls as it leaves.
export function pass(kind) {
  const [pulse, hz, length, roll] = { bike: [scooterPulse, 62, 4, 0.12], auto: [autoPulse, 46, 4.5, 0.1], bus: [dieselPulse, 40, 6, 0.4], car: [scooterPulse, 90, 4, 0.6] }[kind];
  const out = seconds(length), pops = Array.from({ length: 6 }, pulse), mid = length / 2, near = (t) => 1 / (1 + ((t - mid) * 2.4) ** 2);
  const pitch = (t) => 1 - 0.09 * Math.tanh((t - mid) * 2.2);
  for (let t = 0; t < length - 0.1; t += rand(0.96, 1.04) / (hz * pitch(t))) add(out, pick(pops), t, near(t) * rand(0.7, 1));
  add(out, shape(filter(white(length), 'band', 750, 0.4), (t) => near(t) ** 1.4), 0, roll * 1.5);
  return peak(shape(filter(out, 'low', 3200), (t) => Math.min(1, t * 2, (length - t) * 2)));
}
export const cityHum = (length = 8) => rms(loop(mix(length + 1, [filter(white(length + 1), 'low', 190, 0.6), 1.6], [shape(filter(white(length + 1), 'band', 520, 0.5), (t) => 0.7 + 0.3 * Math.sin(TAU * 0.17 * t)), 0.4]), 1), 0.1);
export const room = (length = 6) => rms(loop(mix(length + 0.6, [filter(white(length + 0.6), 'low', 240, 0.6), 1], [filter(white(length + 0.6), 'band', 900, 0.4), 0.12]), 0.6), 0.06);
export const roll = (length = 5) => { // tyres on a rough road
  const long = length + 0.5, out = filter(white(long), 'band', 380, 0.5);
  for (let i = 0; i < long * 22; i++) add(out, burst(0.03, rand(500, 2200), 1.5, 0.004), rand(0, long), rand(0.05, 0.4));
  return rms(loop(out, 0.5), 0.1);
};
export const sizzle = (length = 6) => { // hot oil: a hiss made of small cracks
  const long = length + 0.5, out = shape(filter(white(long), 'high', 3800), () => 0.12);
  const snaps = Array.from({ length: 16 }, () => peak(burst(0.015, rand(2200, 8500), 1.6, rand(0.0008, 0.0025), 0.0002)));
  for (let i = 0; i < long * 260; i++) add(out, pick(snaps), rand(0, long), 0.04 + 0.6 * Math.random() ** 9);
  return rms(loop(out, 0.5), 0.07);
};
export const plastic = (length = 4) => rms(loop(shape(mix(length + 0.4, [filter(white(length + 0.4), 'band', 820, 1.6), 1], [filter(white(length + 0.4), 'band', 2100, 2), 0.4]), (t) => 0.75 + 0.25 * Math.sin(TAU * 19 * t)), 0.4), 0.08); // small hard wheels

// Horns. A reed or a plate makes a rich buzz, and the bell of the horn colours it.
const reed = (length, pitch, level, duty, bands) => { const x = sweep(length, pitch, level, { wave: (p) => (p % 1 < duty ? 1 : -duty / (1 - duty)), breath: 0.06, vibrato: 0.002, rate: 30 }), out = seconds(length); for (const [f, q, l] of bands) add(out, filter(x, 'band', f, q), 0, l); return peak(out); };
export const bulbHorn = () => { // squeeze and let go: "pawp-paawp"
  const honk = (t) => reed(t, [[0, 235], [0.03, 292], [t - 0.07, 285], [t, 205]], [[0, 0], [0.015, 1], [t - 0.08, 0.85], [t, 0]], 0.22, [[620, 2, 1], [1350, 2.5, 0.9], [2600, 3, 0.35], [300, 1, 0.4]]);
  return mix(0.75, [honk(0.2)], [honk(0.36), 1, 0.29]);
};
const electric = (tones, times) => { const out = seconds(times.at(-1)[0] + times.at(-1)[1] + 0.05); for (const [at, t] of times) for (const f of tones) add(out, reed(t, [[0, f * 0.93], [0.03, f], [t, f]], [[0, 0], [0.012, 1], [t - 0.03, 1], [t, 0]], 0.12, [[f * 3, 1, 0.6], [2400, 1.6, 1], [f, 1, 0.5]]), at, 0.6); return peak(out); };
export const beep = () => electric([415], [[0, 0.12], [0.2, 0.26]]);
export const carHorn = () => electric([349, 440], [[0, 0.16], [0.26, 0.5]]);
export const deepHorn = () => electric([233, 294], [[0, 0.9]]);
export const busHorn = () => electric([277, 330, 415], [[0, 0.2], [0.28, 0.2], [0.56, 0.7]]);
export const toyHorn = () => { const out = seconds(0.6); for (const at of [0, 0.24]) add(out, reed(0.18, [[0, 560], [0.04, 690], [0.18, 610]], [[0, 0], [0.02, 1], [0.13, 0.8], [0.18, 0]], 0.3, [[1400, 2, 1], [700, 1, 0.7], [3000, 3, 0.4]]), at); return peak(out); };
export const conch = () => peak(sweep(1.9, [[0, 200], [0.25, 262], [1.5, 266], [1.9, 220]], [[0, 0], [0.2, 0.8], [1.2, 1], [1.9, 0]], { wave: (p) => sine(p) + 0.5 * sine(2 * p) + 0.22 * sine(3 * p) + 0.08 * sine(4 * p), breath: 0.12, vibrato: 0.006, rate: 5 }));

// Bells
export const bikeBell = () => { const out = seconds(1.4), f = rand(2150, 2350); for (let i = 0; i < 9; i++) add(out, struck(1, [[f, 1, 0.3], [f * 1.51, 0.5, 0.16], [f * 2.42, 0.45, 0.1], [f * 1.007, 0.6, 0.35]]), i * 0.043, i % 2 ? 0.6 : 1); return peak(out); };
export const handBell = () => { const out = seconds(2.4); for (const at of [0, 0.21, 0.42, 0.65]) add(out, struck(1.7, [[1180, 1, 0.5], [1187, 0.6, 0.55], [2790, 0.7, 0.25], [4730, 0.4, 0.12], [590, 0.3, 0.6]]), at, rand(0.7, 1)); return peak(out); };
export const templeBell = () => peak(struck(4, [[512, 1, 1.4], [515, 0.7, 1.5], [1045, 0.7, 0.8], [1530, 0.5, 0.5], [2160, 0.35, 0.3], [258, 0.5, 1.7]]));
export const clank = () => { const f = rand(900, 1700); return peak(mix(0.4, [struck(0.4, [[f, 1, 0.05], [f * 2.3, 0.7, 0.035], [f * 3.7, 0.5, 0.02], [f * 0.41, 0.4, 0.04]])], [burst(0.05, 3000, 1, 0.004), 0.8])); };
export const spatula = () => { const out = seconds(1.2); for (let i = 0, t = 0; i < 6; i++, t += rand(0.11, 0.2)) add(out, clank(), t, rand(0.3, 1)); return peak(out); };

// The train
export const chuff = (accent = 1) => { const f = rand(520, 640) * (accent > 0.9 ? 0.9 : 1.08); return peak(mix(0.34, [burst(0.34, f, 0.7, 0.055, 0.012), 1], [burst(0.34, 1900, 0.6, 0.035, 0.008), 0.5], [struck(0.34, [[74, 1, 0.05]], 0.006), 0.25], [burst(0.34, 260, 1, 0.07, 0.02), 0.7])); };
export const clack = () => { const one = () => mix(0.16, [struck(0.16, [[118, 1, 0.03], [310, 0.5, 0.014], [860, 0.3, 0.008], [2050, 0.16, 0.012]])], [burst(0.05, 1500, 0.8, 0.005), 0.8]); return peak(mix(0.4, [one()], [one(), 0.8, 0.13])); };
export const rails = (length = 5) => rms(loop(mix(length + 0.5, [filter(white(length + 0.5), 'low', 170, 0.8), 1.3], [filter(white(length + 0.5), 'band', 620, 1), 0.25], [filter(white(length + 0.5), 'band', 2700, 5), 0.05]), 0.5), 0.1);
export const steamWhistle = (length = 2.1) => { // three pipes and a lot of steam
  const out = seconds(length);
  for (const [f, l] of [[466, 1], [587, 0.85], [698, 0.7], [932, 0.25]]) add(out, sweep(length, [[0, f * 0.86], [0.14, f], [length - 0.4, f * 1.003], [length, f * 0.88]], [[0, 0], [0.1, 0.9], [0.5, 1], [length - 0.4, 0.9], [length, 0]], { wave: (p) => sine(p) + 0.22 * sine(3 * p) + 0.1 * sine(2 * p), vibrato: 0.004, rate: 6.3 }), 0, l);
  const air = shape(filter(white(length), 'band', 2300, 0.5), (t) => line([[0, 0], [0.04, 1], [0.3, 0.5], [length - 0.3, 0.45], [length, 0]], t));
  return peak(mix(length, [peak(out)], [air, 0.45]));
};
export const toot = () => mix(1.1, [steamWhistle(0.45)], [steamWhistle(0.6), 1, 0.5]);
export const steam = () => peak(mix(2, [shape(filter(white(2), 'high', 2200, 0.5), (t) => Math.min(1, t * 30) * Math.exp(-t / 0.55)), 1], [burst(2, 700, 0.5, 0.35, 0.02), 0.5]));

// Cricket and small things
export const bat = () => { // rubber ball on willow: a dry crack, then the hollow wood
  const k = rand(0.96, 1.05);
  return peak(drive(mix(0.3, [struck(0.3, [[430 * k, 1, 0.02], [1080 * k, 0.9, 0.011], [1760 * k, 0.6, 0.007], [2900 * k, 0.4, 0.004], [185 * k, 0.6, 0.03]], 0.0003)], [burst(0.03, 3200, 0.5, 0.0018, 0.0002), 2.6]), 1.5));
};
export const bounce = () => peak(mix(0.2, [sweep(0.2, [[0, 260], [0.03, 165], [0.2, 140]], [[0, 0], [0.002, 1], [0.05, 0.3], [0.2, 0]])], [burst(0.04, 900, 0.8, 0.005), 0.6]));
export const wicket = () => { const out = mix(1.2, [bounce(), 0.6]); for (const [at, f] of [[0.01, 610], [0.05, 820], [0.21, 700], [0.34, 930], [0.41, 560], [0.6, 760]]) add(out, struck(0.2, [[f, 1, 0.02], [f * 2.7, 0.6, 0.01], [f * 4.9, 0.3, 0.005]], 0.0003), at, rand(0.4, 1)); return peak(out); };
export const catchBall = () => peak(burst(0.12, 700, 0.8, 0.014));
export const steps = () => { const out = seconds(1.7); for (let i = 0; i < 8; i++) add(out, mix(0.12, [burst(0.12, 260, 0.9, 0.015), 1], [burst(0.12, 2300, 0.7, 0.022, 0.006), 0.25]), i * 0.2 + rand(0, 0.012), 0.45 + i * 0.07); return peak(out); };
export const click = () => peak(mix(0.09, [struck(0.09, [[1250, 1, 0.006], [2900, 0.6, 0.004], [420, 0.6, 0.012]], 0.0003)], [burst(0.03, 4000, 0.8, 0.002), 0.6]));
export const tick = () => peak(struck(0.08, [[2100, 1, 0.008], [3600, 0.6, 0.004], [760, 0.5, 0.012]], 0.0003));
export const whoosh = () => peak(filterSweep(0.7, [[0, 400], [0.3, 1900], [0.7, 500]], [[0, 0], [0.28, 1], [0.7, 0]]));
function filterSweep(length, points, level) { const x = white(length), out = seconds(length); let low = 0, band = 0; for (let i = 0; i < x.length; i++) { const t = i / SR, f = 2 * Math.sin(Math.PI * line(points, t) / SR); low += f * band; band += f * (x[i] - low - band * 0.8); out[i] = band * line(level, t); } return out; }
export const boing = () => peak(mix(0.8, [sweep(0.8, [[0, 210], [0.12, 470], [0.8, 300]], [[0, 0], [0.01, 1], [0.8, 0]], { vibrato: 0.13, rate: 17, wave: (p) => sine(p) + 0.3 * sine(2.7 * p) })], [whoosh(), 0.5]));
export const zoom = () => peak(sweep(1.5, [[0, 420], [0.5, 1150], [1.1, 1250], [1.5, 640]], [[0, 0], [0.1, 0.8], [0.9, 1], [1.5, 0]], { wave: (p) => Math.tanh(2 * sine(p)) + 0.4 * sine(3.02 * p), breath: 0.25, vibrato: 0.02, rate: 38 }));
export const blip = () => { const out = seconds(1.6), pops = Array.from({ length: 6 }, scooterPulse); for (let t = 0; t < 1.45;) { add(out, pick(pops), t, line([[0, 0.5], [0.3, 1], [1, 0.8], [1.45, 0.2]], t) * rand(0.8, 1)); t += rand(0.97, 1.03) / line([[0, 30], [0.45, 88], [0.95, 80], [1.45, 32]], t); } return peak(out); };

// The hero entry: everything is original.
const CHORD = [1, 1.5, 2, 2.378]; // root, fifth, octave, minor third above
export const stab = () => brass(CHORD.map((r) => r * 146.83), 0.75, [[0, 0], [0.025, 1], [0.12, 0.7], [0.45, 0.55], [0.75, 0]]);
export const brassNote = () => brass([73.42, 146.83, 147.6], 0.62, [[0, 0], [0.03, 1], [0.4, 0.75], [0.62, 0]]);
function brass(tones, length, level) { // the sound opens as it gets loud
  const x = seconds(length);
  for (const f of tones) for (const d of [0.996, 1.004]) add(x, sweep(length, [[0, f * d * 0.94], [0.04, f * d], [length, f * d]], [[0, 1], [length, 1]], { wave: (p) => 2 * (p % 1) - 1, vibrato: 0.002 }));
  const dark = filter(x, 'low', 500), bright = filter(filter(x, 'low', 3400, 0.9), 'high', 300);
  for (let i = 0; i < x.length; i++) { const l = line(level, i / SR); x[i] = (dark[i] * 0.7 + bright[i] * l * l) * l; }
  return peak(drive(peak(x), 1.7));
}
export const bigDrum = () => peak(filter(drive(mix(1.1, [sweep(1.1, [[0, 210], [0.05, 104], [0.4, 72], [1.1, 58]], [[0, 0], [0.002, 1], [0.1, 0.5], [0.4, 0.12], [1.1, 0]])], [burst(0.1, 1700, 0.6, 0.009), 1.6], [burst(0.4, 330, 0.7, 0.06), 1.4]), 2.4), 'high', 85));
export const parai = () => { const k = rand(0.98, 1.02); return peak(mix(0.35, [struck(0.35, [[292 * k, 1, 0.05], [465 * k, 0.8, 0.035], [668 * k, 0.6, 0.025], [1010 * k, 0.4, 0.014]], 0.0004)], [burst(0.12, 2700, 0.7, 0.014, 0.0003), 1.4])); }; // flat frame drum, hit with a stick
export const rim = () => peak(mix(0.12, [struck(0.12, [[780, 1, 0.012], [1490, 0.7, 0.008]], 0.0003)], [burst(0.06, 4800, 0.7, 0.009, 0.0003), 1.2]));
export const drone = (length = 6) => { const long = length + 0.5, x = seconds(long); for (const f of [36.71, 73.42, 73.9, 110.1]) add(x, sweep(long, [[0, f], [long, f]], [[0, 1], [long, 1]], { wave: (p) => 2 * (p % 1) - 1 })); return rms(loop(shape(filter(filter(x, 'low', 620, 1), 'high', 90), (t) => 0.75 + 0.25 * Math.sin(TAU * t / 3)), 0.5), 0.1); };
export const boom = () => peak(drive(mix(3, [sweep(3, [[0, 120], [0.12, 52], [1, 33], [3, 26]], [[0, 0], [0.003, 1], [0.5, 0.6], [1.6, 0.18], [3, 0]]), 1.2], [burst(3, 240, 0.5, 0.4, 0.002), 1.3], [burst(1, 1800, 0.5, 0.05), 0.7]), 1.7));
export const door = () => peak(mix(0.7, [struck(0.7, [[68, 1, 0.07], [142, 0.8, 0.045], [330, 0.4, 0.02]]), 1], [burst(0.3, 480, 0.6, 0.03), 1.2], [click(), 0.5, 0.045], [clank(), 0.12, 0.05]));
export const glasses = () => peak(mix(1.2, [click(), 0.8], [click(), 1, 0.13], [struck(1, [[3150, 1, 0.22], [4720, 0.6, 0.15], [6900, 0.3, 0.09]]), 0.45, 0.14], [whoosh(), 0.25]));
