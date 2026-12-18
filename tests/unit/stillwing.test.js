import { test, expect } from 'vitest';
import { flock, hop, stopwatch } from '../../stillwing/flock.js';

test('each perch can hold the only still bird', () => {
  for (let i = 0; i < 72; i++) {
    const birds = flock(() => (i + .5) / 72);
    expect(birds).toHaveLength(72);
    expect(birds.filter(b => b.still)).toEqual([birds[i]]);
  }
});

test('hops go in both directions and start within two seconds', () => {
  expect(hop(() => 0).x).toBeLessThan(0);
  const last = hop(() => .999);
  expect(last.x).toBeGreaterThan(0);
  expect(last.delay).toBeLessThan(2000);
});

test('the clock counts up and skips pauses', () => {
  const clock = stopwatch();
  clock.run(true, 100);
  expect(clock.read(60099)).toBe('00:59');
  clock.run(false, 60100);
  expect(clock.read(90000)).toBe('01:00');
  clock.run(true, 92000);
  clock.run(true, 93000);
  expect(clock.read(94000)).toBe('01:02');
});
