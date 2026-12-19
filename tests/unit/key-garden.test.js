import { expect, test } from 'vitest';
import { bass, frequency, label, layout, pitch } from '../../key-garden/music.js';

test('the keyboard has 36 white keys and 25 black keys', () => {
  const keys = layout(36, 5);
  expect(keys).toHaveLength(61);
  expect(keys.filter(k => k.black)).toHaveLength(25);
  expect(label(keys.at(-1).note)).toBe('C7');
  expect(label(60)).toBe('C4');
});

test('detects single notes across the keyboard and ignores silence', () => {
  expect(pitch(new Float32Array(4096), 48000)).toBeNull();
  for (const rate of [44100, 48000]) {
    for (let n = 36; n <= 96; n++) {
      const signal = Float32Array.from({ length: 4096 }, (_, i) => {
        const phase = 2 * Math.PI * frequency(n) * i / rate;
        return .3 * Math.sin(phase) + .12 * Math.sin(phase * 2);
      });
      expect(pitch(signal, rate)).toBe(n);
    }
  }
});

test('every key has a unique shortcut', async () => {
  const { shortcuts, keyboardNote } = await import('../../key-garden/music.js');
  expect(shortcuts.map(({ code, shift }) => keyboardNote(code, shift)))
    .toEqual(Array.from({ length: 61 }, (_, i) => 36 + i));
});

test('the bass boost is full for C1, partial for C3 and zero above 160 Hz', () => {
  expect(bass(frequency(24))).toBe(1);
  expect(bass(frequency(48))).toBeCloseTo(.27, 1);
  expect(bass(frequency(60))).toBe(0);
});
