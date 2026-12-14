const KEY = 'cp-muted';
const MAX_VOICES = 12;

// Reading globalThis.localStorage can throw when storage is blocked.
function defaultStorage() {
  try { return globalThis.localStorage; } catch { return null; }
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
      const compressor = ctx.createDynamicsCompressor();
      output = ctx.createGain();
      output.gain.value = 0.6;
      output.connect(compressor).connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  // A short sung vowel: a sawtooth with vibrato through a low-pass filter.
  function playNote(freq, { duration = 0.7 } = {}) {
    if (!ctx || muted || live >= MAX_VOICES) return;
    const start = ctx.currentTime;
    const end = start + duration;

    const voice = ctx.createOscillator();
    voice.type = 'sawtooth';
    voice.frequency.value = freq;

    const vibrato = ctx.createOscillator();
    vibrato.frequency.value = 5.5;
    const depth = ctx.createGain();
    depth.gain.value = freq * 0.012;
    vibrato.connect(depth).connect(voice.frequency);

    const mouth = ctx.createBiquadFilter();
    mouth.type = 'lowpass';
    mouth.Q.value = 6;
    mouth.frequency.setValueAtTime(freq * 1.5, start);
    mouth.frequency.linearRampToValueAtTime(freq * 3.5, start + 0.12);
    mouth.frequency.linearRampToValueAtTime(freq * 2, end);

    const volume = ctx.createGain();
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.linearRampToValueAtTime(0.25, start + 0.05);
    volume.gain.exponentialRampToValueAtTime(0.0001, end);

    voice.connect(mouth).connect(volume).connect(output);

    live++;
    voice.onended = () => {
      live--;
      volume.disconnect();
    };
    voice.start(start);
    vibrato.start(start);
    voice.stop(end);
    vibrato.stop(end);
  }

  return {
    unlock,
    playNote,
    isMuted: () => muted,
    setMuted(value) {
      muted = value;
      try { storage.setItem(KEY, value ? '1' : '0'); } catch { /* no storage */ }
      if (output) output.gain.value = value ? 0 : 0.6;
    },
  };
}
