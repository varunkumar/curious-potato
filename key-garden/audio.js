import { frequency } from './music.js';

let context, master;
let muted = false;
try { muted = localStorage.getItem('cp-muted') === '1'; } catch { /* Storage is optional. */ }

export const sound = {
  isMuted: () => muted,
  setMuted(value) {
    muted = value;
    if (master) master.gain.value = muted ? 0 : 0.16;
    try { localStorage.setItem('cp-muted', muted ? '1' : '0'); } catch { /* Storage is optional. */ }
  },
  unlock() {
    if (!context) {
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.16;
      master.connect(context.createDynamicsCompressor()).connect(context.destination);
    }
    if (context.state !== 'running') context.resume();
    return context;
  },
};

const voices = {
  Piano: [[1, 1], [2, .4], [3.01, .16]],
  Bell: [[1, .85], [2.76, .35], [5.4, .22]],
  Organ: [[1, .72], [2, .4], [4, .2]],
  Flute: [[1, .9], [2, .1]],
  Reed: [[1, .7], [1.006, .42], [3, .26]],
};

export function play(note, instrument, velocity) {
  const ctx = sound.unlock();
  const now = ctx.currentTime;
  const envelope = ctx.createGain();
  envelope.connect(master);
  const gain = envelope.gain;
  const attack = instrument === 'Flute' ? .045 : .006;
  gain.setValueAtTime(0, now);
  gain.linearRampToValueAtTime(velocity, now + attack);
  if (instrument === 'Piano' || instrument === 'Bell') gain.setTargetAtTime(0, now + attack, .85);
  const oscillators = voices[instrument].map(([ratio, level]) => {
    const osc = ctx.createOscillator();
    osc.frequency.value = frequency(note) * ratio;
    if (instrument === 'Reed') osc.type = 'triangle';
    const part = ctx.createGain();
    part.gain.value = level;
    osc.connect(part).connect(envelope);
    osc.start();
    return osc;
  });
  return () => {
    const end = Math.max(now + .045, ctx.currentTime);
    gain.setTargetAtTime(0, end, .045);
    for (const osc of oscillators) osc.stop(end + .3);
  };
}
