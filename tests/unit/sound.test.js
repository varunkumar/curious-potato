import { test, expect } from 'vitest';
import { createSound, INSTRUMENTS, BACKING } from '../../shared/sound.js';

function param() {
  return { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} };
}
function node(extra = {}) {
  return { connect(next) { return next; }, disconnect() {}, ...extra };
}

// Web Audio does not exist in Node. The fake counts sung notes: one filter for each voice.
class Fake {
  static last;
  constructor() {
    this.state = 'suspended';
    this.currentTime = 0;
    this.destination = node();
    this.voices = 0;
    this.starts = 0;
    this.resumes = 0;
    this.oscillators = [];
    Fake.last = this;
  }
  resume() { this.resumes++; return Promise.resolve(); }
  createGain() { return node({ gain: param() }); }
  createBiquadFilter() { this.voices++; return node({ frequency: param(), Q: param() }); }
  createDynamicsCompressor() { return node(); }
  createBuffer(channels, length) { return { getChannelData: () => new Float32Array(length) }; }
  createBufferSource() {
    return node({ buffer: null, start: () => { this.starts++; }, stop() {} });
  }
  createOscillator() {
    const osc = node({
      frequency: param(),
      onended: null,
      start: () => { this.starts++; },
      stop() {},
    });
    this.oscillators.push(osc);
    return osc;
  }
}

function memoryStorage() {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) };
}
const make = (storage = memoryStorage()) => createSound({ AudioContextClass: Fake, storage });

test('the first tap schedules a note and resumes on pointer up', () => {
  const s = make();
  s.unlock();
  s.playNote(440);
  expect(Fake.last.starts).toBeGreaterThan(0);
  s.unlock();
  expect(Fake.last.resumes).toBe(2);
});

test('does not resume a running context, and resumes an interrupted one', () => {
  const s = make();
  s.unlock();
  Fake.last.state = 'running';
  s.unlock();
  expect(Fake.last.resumes).toBe(1);
  Fake.last.state = 'interrupted';
  s.unlock();
  expect(Fake.last.resumes).toBe(2);
});

test('plays nothing before unlock', () => {
  Fake.last = undefined;
  make().playNote(440);
  expect(Fake.last).toBeUndefined();
});

test('muted plays nothing and the setting persists', () => {
  const storage = memoryStorage();
  const s = make(storage);
  s.unlock();
  s.setMuted(true);
  s.playNote(440);
  expect(Fake.last.starts).toBe(0);
  expect(storage.getItem('cp-muted')).toBe('1');
  expect(make(storage).isMuted()).toBe(true);
});

test('caps live voices at 24, and an ended voice frees its place', () => {
  const s = make();
  s.unlock();
  for (let i = 0; i < 40; i++) s.playNote(440);
  expect(Fake.last.voices).toBe(24);
  Fake.last.oscillators.forEach((o) => o.onended?.());
  s.playNote(440);
  expect(Fake.last.voices).toBe(25);
});

test('works without Web Audio', () => {
  const s = createSound({ AudioContextClass: null, storage: memoryStorage() });
  expect(() => { s.unlock(); s.playNote(440); }).not.toThrow();
});

test('works when storage throws', () => {
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  const s = createSound({ AudioContextClass: Fake, storage: broken });
  s.setMuted(true);
  expect(s.isMuted()).toBe(true);
});

test('every instrument plays, and an unknown one plays the voice', () => {
  const made = (instrument) => {
    const s = make();
    s.unlock();
    s.playNote(440, { instrument });
    return Fake.last.oscillators;
  };
  const shape = (list) => JSON.stringify(list.map((o) => [o.type, o.frequency.value]));
  const all = INSTRUMENTS.map((id) => made(id));
  expect(INSTRUMENTS).toEqual(['voice', 'piano', 'xylophone', 'bell', 'sitar', 'bansuri', 'tabla', 'harmonium', 'flute']);
  for (const list of all) expect(list.length).toBeGreaterThan(0);
  expect(new Set(all.map(shape)).size).toBe(INSTRUMENTS.length);
  expect(shape(made('kazoo'))).toBe(shape(made('voice')));
});

test('a delayed note starts later on the audio clock', () => {
  const s = make();
  s.unlock();
  Fake.last.currentTime = 5;
  const at = [];
  const create = Fake.last.createOscillator.bind(Fake.last);
  Fake.last.createOscillator = () => Object.assign(create(), { start: (t) => at.push(t) });
  s.playNote(440, { delay: 0.1 });
  expect(at[0]).toBeCloseTo(5.1);
});

test('a held note sounds for longer', () => {
  const stopAt = (options) => {
    const s = make();
    s.unlock();
    const at = [];
    const create = Fake.last.createOscillator.bind(Fake.last);
    Fake.last.createOscillator = () => Object.assign(create(), { stop: (t) => at.push(t) });
    s.playNote(440, options);
    return at[0];
  };
  for (const instrument of INSTRUMENTS) {
    expect(stopAt({ instrument, extra: 0.8 })).toBeCloseTo(stopAt({ instrument }) + 0.8);
  }
});

test('each backing instrument plays, and is not in the melody picker', () => {
  for (const instrument of BACKING) {
    const s = make();
    s.unlock();
    s.playNote(110, { instrument, backing: true });
    expect(Fake.last.voices).toBe(1);
    expect(Fake.last.starts).toBeGreaterThan(0);
    expect(INSTRUMENTS).not.toContain(instrument);
  }
  expect(BACKING).toEqual(['strings', 'guitar', 'bass', 'kick', 'snare', 'hat', 'tanpura']);
});

test('the backing has its own cap, so that it cannot take the place of a sung note', () => {
  const s = make();
  s.unlock();
  for (let i = 0; i < 60; i++) s.playNote(110, { instrument: 'strings', backing: true });
  const full = Fake.last.voices;
  s.playNote(440);
  expect(Fake.last.voices).toBe(full + 1);
});

test('a drone waits for the first tap', () => {
  expect(make().drone(130)).toBeNull();
});

test('a drone follows its level and is silent when the sound is off', () => {
  const s = make();
  s.unlock();
  const levels = [];
  const ctx = Fake.last;
  const real = ctx.createGain.bind(ctx);
  const gains = [];
  ctx.createGain = () => {
    const gain = real();
    gains.push(gain);
    return gain;
  };
  const drone = s.drone(130);
  gains[0].gain.setTargetAtTime = (value) => levels.push(value);
  expect(ctx.oscillators.length).toBeGreaterThan(1);
  drone.set(1);
  drone.set(1); // no change, so no new step
  s.setMuted(true);
  drone.set(1);
  expect(levels).toHaveLength(2);
  expect(levels[0]).toBeGreaterThan(0);
  expect(levels[1]).toBe(0);
});
