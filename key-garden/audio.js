import { bass, frequency } from './music.js';

let context, master;
const LEVEL = 0.3;
let muted = false;
try { muted = localStorage.getItem('cp-muted') === '1'; } catch { /* Storage is optional. */ }

export const sound = {
  isMuted: () => muted,
  setMuted(value) {
    muted = value;
    if (master) master.gain.value = muted ? 0 : LEVEL;
    try { localStorage.setItem('cp-muted', muted ? '1' : '0'); } catch { /* Storage is optional. */ }
  },
  unlock() {
    if (!context) {
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : LEVEL;
      master.connect(context.createDynamicsCompressor()).connect(context.destination);
    }
    if (context.state !== 'running') context.resume();
    return context;
  },
};

// Each partial has a frequency ratio, level, waveform, and optional decay time.
const voices = {
  Piano: { attack: .004, tail: .055, parts: [
    [1, .95, 'triangle', .78], [2.002, .52, 'sine', .32], [3.01, .26, 'sine', .14], [5.02, .18, 'sine', .04],
  ] },
  Bell: { attack: .002, tail: .32, parts: [
    [1, .68, 'sine', 1.5], [2.76, .5, 'sine', .72], [5.4, .22, 'sine', .28],
  ] },
  Organ: { attack: .012, tail: .025, parts: [
    [.5, .42, 'sine'], [1, .76, 'sine'], [2, .42, 'sine'], [3, .32, 'sine'], [4, .16, 'sine'],
  ] },
  Flute: { attack: .07, tail: .055, vibrato: 14, parts: [
    [1, .92, 'sine'], [2, .08, 'sine'],
  ] },
  Reed: { attack: .028, tail: .035, parts: [
    [1, .55, 'sawtooth'], [1.006, .22, 'square'], [2, .15, 'triangle'],
  ] },
};

export function play(note, instrument, velocity) {
  const ctx = sound.unlock();
  const now = ctx.currentTime;
  const envelope = ctx.createGain();
  envelope.connect(master);
  const gain = envelope.gain;
  const { attack, tail, parts: base, vibrato } = voices[instrument];
  // A low note gets more volume and higher partials, so that a small speaker still plays it.
  const low = bass(frequency(note));
  const parts = low ? [...base, ...[2, 3, 4].map(ratio => [ratio, .8 * low, 'sine', base[0][3]])] : base;
  gain.setValueAtTime(0, now);
  gain.linearRampToValueAtTime(velocity * (1 + low), now + attack);
  const oscillators = parts.map(([ratio, level, type, decay]) => {
    const osc = ctx.createOscillator();
    osc.frequency.value = frequency(note) * ratio;
    osc.type = type;
    const part = ctx.createGain();
    part.gain.setValueAtTime(level, now);
    if (decay) part.gain.setTargetAtTime(0, now + attack, decay);
    osc.connect(part).connect(envelope);
    osc.start();
    return osc;
  });
  if (vibrato) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 5.4;
    depth.gain.value = vibrato;
    lfo.connect(depth);
    for (const osc of oscillators) depth.connect(osc.detune);
    lfo.start();
    oscillators.push(lfo);
  }
  return () => {
    const end = Math.max(now + attack, now + .045, ctx.currentTime);
    gain.setTargetAtTime(0, end, tail);
    for (const osc of oscillators) osc.stop(end + tail * 7);
  };
}
