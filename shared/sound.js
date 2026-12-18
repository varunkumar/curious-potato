const KEY = 'cp-muted';
const MAX_VOICES = 24;
const MAX_UNDER = 32; // the backing has its own places, so it cannot silence a sung note

// How each instrument is made. `parts` are oscillators: [type, pitch ratio, level].
// `filter` is a low-pass filter: pitch ratios at the start, at the peak and at the end.
const VOICES = {
  voice: { parts: [['sawtooth', 1, 1]], level: 0.25, attack: 0.05, length: 0.7,
    filter: [1.5, 3.5, 2], q: 6, vibrato: [5.5, 0.012, 0] },
  piano: { parts: [['triangle', 1, 1], ['sine', 2, 0.4], ['sine', 3, 0.15]], level: 0.3,
    attack: 0.005, length: 1.2, filter: [8, 6, 2], q: 0.7 },
  xylophone: { parts: [['sine', 1, 1], ['sine', 3.93, 0.35]], level: 0.4,
    attack: 0.003, length: 0.45, filter: [12, 8, 4], q: 0.7 },
  bell: { parts: [['sine', 1, 1], ['sine', 2.76, 0.45], ['sine', 5.4, 0.2]], level: 0.22,
    attack: 0.005, length: 2, filter: [14, 12, 8], q: 0.5 },
  // Buzzing strings: two detuned saws, a sharp filter that closes, and a small bend.
  sitar: { parts: [['sawtooth', 1, 0.8], ['sawtooth', 1.005, 0.6], ['square', 2, 0.15]], level: 0.16,
    attack: 0.004, length: 1.6, filter: [9, 7, 1.6], q: 9, bend: [1.035, 0.09] },
  // Bamboo flute: soft start, a slide up to the pitch and late vibrato.
  bansuri: { parts: [['sine', 2, 1], ['triangle', 4, 0.12]], level: 0.22,
    attack: 0.12, length: 1.1, hold: 0.7, filter: [5, 8, 5], q: 0.7, vibrato: [5, 0.01, 0.3], bend: [0.96, 0.14] },
  // Tabla: a hand drum with a fast drop in pitch.
  tabla: { parts: [['sine', 1, 1], ['sine', 2, 0.5], ['triangle', 3, 0.2]], level: 0.45,
    attack: 0.002, length: 0.35, filter: [10, 5, 2], q: 1, bend: [1.5, 0.035] },
  // Reed organ: steady sound with a low octave.
  harmonium: { parts: [['sawtooth', 1, 0.6], ['sawtooth', 1.008, 0.5], ['square', 0.5, 0.25]], level: 0.14,
    attack: 0.08, length: 0.9, hold: 0.75, filter: [3, 4, 3.5], q: 1 },
  // Concert flute: a clear high tone, one octave above the bansuri, with even vibrato.
  flute: { parts: [['sine', 4, 1], ['sine', 8, 0.12]], level: 0.16,
    attack: 0.06, length: 0.9, hold: 0.7, filter: [10, 12, 10], q: 0.5, vibrato: [5.2, 0.008, 0.15] },
};
export const INSTRUMENTS = Object.keys(VOICES);

// The instruments under a tune. The player cannot sing with these.
// `noise` adds a burst of noise. `type` changes the filter.
const UNDER = {
  strings: { parts: [['sawtooth', 1, 0.6], ['sawtooth', 1.006, 0.6]], level: 0.045,
    attack: 0.08, length: 0.55, hold: 0.8, filter: [3, 4, 3], q: 0.7 },
  guitar: { parts: [['sawtooth', 1, 0.5], ['triangle', 2, 0.5]], level: 0.05,
    attack: 0.004, length: 0.45, filter: [8, 5, 1.5], q: 1 },
  bass: { parts: [['triangle', 1, 1], ['sine', 2, 0.35]], level: 0.3,
    attack: 0.008, length: 0.5, filter: [6, 5, 2], q: 0.7 },
  kick: { parts: [['sine', 1, 1]], level: 0.5, attack: 0.002, length: 0.22,
    filter: [8, 6, 3], q: 0.7, bend: [2.6, 0.06] },
  snare: { parts: [['triangle', 1, 0.4]], noise: 0.7, level: 0.18, attack: 0.002, length: 0.16,
    filter: [40, 36, 20], q: 0.7 },
  hat: { parts: [], noise: 1, type: 'highpass', level: 0.07, attack: 0.001, length: 0.05,
    filter: [7, 7, 7], q: 0.7 },
  // The drone under a raga: long, buzzing strings.
  tanpura: { parts: [['sawtooth', 1, 0.5], ['sawtooth', 1.003, 0.4], ['sine', 2, 0.4]], level: 0.07,
    attack: 0.05, length: 1.4, hold: 0.6, filter: [4, 8, 2], q: 3 },
};
export const BACKING = Object.keys(UNDER);

// C major pentatonic, from C4 to D5. All the toys use this scale, so any mix of notes sounds good.
export const SCALE = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33];

const spec = (instrument) => VOICES[instrument] ?? UNDER[instrument] ?? VOICES.voice;

// One second of noise for each context, for the drums.
const noises = new WeakMap();
function noise(ctx) {
  let buffer = noises.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ctx, buffer);
  }
  return buffer;
}

// Reading globalThis.localStorage can throw when storage is blocked.
function defaultStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}

const LEVEL = 0.6;
const DRONE = 0.14; // the loudest level of a tone that has no end

// The end of the chain, the same for live sound and for a file.
function mixer(ctx) {
  const compressor = ctx.createDynamicsCompressor();
  const output = ctx.createGain();
  output.gain.value = LEVEL;
  output.connect(compressor).connect(ctx.destination);
  return output;
}

// The oscillators and filters for one note. Returns what to clean up after it.
function voice(ctx, output, freq, instrument, start, extra = 0) {
  const {
    parts, level, attack, length, hold = 0, filter, q, vibrato, bend, type = 'lowpass', noise: hiss,
  } = spec(instrument);
  const end = start + length + extra; // a held note lasts longer

  const tone = ctx.createBiquadFilter();
  tone.type = type;
  tone.Q.value = q;
  tone.frequency.setValueAtTime(freq * filter[0], start);
  tone.frequency.linearRampToValueAtTime(freq * filter[1], start + 0.12);
  tone.frequency.linearRampToValueAtTime(freq * filter[2], end);

  const volume = ctx.createGain();
  volume.gain.setValueAtTime(0.0001, start);
  volume.gain.linearRampToValueAtTime(level, start + attack);
  if (hold) volume.gain.linearRampToValueAtTime(level * 0.8, start + length * hold + extra);
  volume.gain.exponentialRampToValueAtTime(0.0001, end);
  tone.connect(volume).connect(output);

  const sources = parts.map(([type, ratio, gain]) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    const pitch = freq * ratio;
    osc.frequency.value = pitch;
    if (bend) {
      osc.frequency.setValueAtTime(pitch * bend[0], start);
      osc.frequency.exponentialRampToValueAtTime(pitch, start + bend[1]);
    }
    const mix = ctx.createGain();
    mix.gain.value = gain;
    osc.connect(mix).connect(tone);
    return osc;
  });

  if (hiss) {
    const burst = ctx.createBufferSource();
    burst.buffer = noise(ctx);
    const mix = ctx.createGain();
    mix.gain.value = hiss;
    burst.connect(mix).connect(tone);
    sources.push(burst);
  }

  if (vibrato) {
    const [rate, depth, wait] = vibrato;
    const wobble = ctx.createOscillator();
    wobble.frequency.value = rate;
    const amount = ctx.createGain();
    amount.gain.setValueAtTime(wait ? 0 : freq * depth, start);
    if (wait) amount.gain.linearRampToValueAtTime(freq * depth, start + wait);
    wobble.connect(amount);
    for (const osc of sources) amount.connect(osc.frequency);
    sources.push(wobble);
  }

  for (const source of sources) {
    source.start(start);
    source.stop(end);
  }
  return { first: sources[0], volume };
}

// The whole tune as samples, faster than real time.
export async function renderTune(notes, { rate = 44100 } = {}) {
  const end = Math.max(...notes.map((n) => n.t + (n.extra ?? 0) + spec(n.inst).length));
  const ctx = new OfflineAudioContext(1, Math.ceil((end + 0.1) * rate), rate);
  const output = mixer(ctx);
  for (const { t, freq, inst, extra } of notes) voice(ctx, output, freq, inst, t, extra);
  return (await ctx.startRendering()).getChannelData(0);
}

export function createSound({
  AudioContextClass = globalThis.AudioContext,
  storage = defaultStorage(),
  onAudioChange,
} = {}) {
  let ctx = null;
  let output = null;
  let live = 0;
  let under = 0;
  let muted = false;
  try { muted = storage.getItem(KEY) === '1'; } catch { /* no storage */ }

  function unlock() {
    if (!AudioContextClass) return;
    if (!ctx) {
      ctx = new AudioContextClass();
      output = mixer(ctx);
      onAudioChange?.(ctx, output, muted);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  function playNote(freq, { instrument = 'voice', delay = 0, extra = 0, backing = false } = {}) {
    if (!ctx || muted || (backing ? under >= MAX_UNDER : live >= MAX_VOICES)) return;
    if (backing) under++;
    else live++;
    const { first, volume } = voice(ctx, output, freq, instrument, ctx.currentTime + delay, extra);
    first.onended = () => {
      if (backing) under--;
      else live--;
      volume.disconnect();
    };
  }

  // A soft tone with no end. Set its level from 0 to 1. Null until the sound is unlocked.
  function drone(freq) {
    if (!ctx) return null;
    const volume = ctx.createGain();
    volume.gain.value = 0;
    volume.connect(output);
    for (const [ratio, level] of [[1, 1], [1.5, 0.5], [2.005, 0.25]]) {
      const osc = ctx.createOscillator();
      osc.frequency.value = freq * ratio;
      const mix = ctx.createGain();
      mix.gain.value = level;
      osc.connect(mix).connect(volume);
      osc.start();
    }
    let last = 0;
    return {
      set(level) {
        const target = muted ? 0 : level * DRONE;
        if (target === last || (target && Math.abs(target - last) < 0.002)) return;
        last = target;
        volume.gain.setTargetAtTime(target, ctx.currentTime, 0.1);
      },
    };
  }

  return {
    unlock,
    playNote,
    drone,
    isMuted: () => muted,
    setMuted(value) {
      muted = value;
      try { storage.setItem(KEY, value ? '1' : '0'); } catch { /* no storage */ }
      if (output) {
        output.gain.value = value ? 0 : LEVEL;
        onAudioChange?.(ctx, output, muted);
      }
    },
  };
}
