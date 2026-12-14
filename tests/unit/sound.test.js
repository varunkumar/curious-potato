import { test, expect } from 'vitest';
import { createSound } from '../../shared/sound.js';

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

test('caps live voices at 12, and an ended voice frees its place', () => {
  const s = make();
  s.unlock();
  for (let i = 0; i < 30; i++) s.playNote(440);
  expect(Fake.last.voices).toBe(12);
  Fake.last.oscillators.forEach((o) => o.onended?.());
  s.playNote(440);
  expect(Fake.last.voices).toBe(13);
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
