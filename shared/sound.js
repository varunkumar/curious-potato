const KEY = 'cp-muted';
const MAX_VOICES = 24;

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

// Reading globalThis.localStorage can throw when storage is blocked.
function defaultStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}

const LEVEL = 0.6;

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
    parts, level, attack, length, hold = 0, filter, q, vibrato, bend,
  } = VOICES[instrument] ?? VOICES.voice;
  const end = start + length + extra; // a held note lasts longer

  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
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
  const end = Math.max(...notes.map((n) => n.t + (n.extra ?? 0) + (VOICES[n.inst] ?? VOICES.voice).length));
  const ctx = new OfflineAudioContext(1, Math.ceil((end + 0.1) * rate), rate);
  const output = mixer(ctx);
  for (const { t, freq, inst, extra } of notes) voice(ctx, output, freq, inst, t, extra);
  return (await ctx.startRendering()).getChannelData(0);
}

export function createSound({
  AudioContextClass = globalThis.AudioContext,
  storage = defaultStorage(),
} = {}) {
  let ctx = null;
  let output = null;
  let live = 0;
  let muted = false;
  try { muted = storage.getItem(KEY) === '1'; } catch { /* no storage */ }

  function unlock() {
    if (!AudioContextClass) return;
    if (!ctx) {
      ctx = new AudioContextClass();
      output = mixer(ctx);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  function playNote(freq, { instrument = 'voice', delay = 0, extra = 0 } = {}) {
    if (!ctx || muted || live >= MAX_VOICES) return;
    live++;
    const { first, volume } = voice(ctx, output, freq, instrument, ctx.currentTime + delay, extra);
    first.onended = () => {
      live--;
      volume.disconnect();
    };
  }

  return {
    unlock,
    playNote,
    isMuted: () => muted,
    setMuted(value) {
      muted = value;
      try { storage.setItem(KEY, value ? '1' : '0'); } catch { /* no storage */ }
      if (output) output.gain.value = value ? 0 : LEVEL;
    },
  };
}
