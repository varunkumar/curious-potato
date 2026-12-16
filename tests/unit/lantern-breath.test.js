import { describe, expect, test } from 'vitest';
import { createBreath, IN, OUT, REST } from '../../lantern-breath/breath.js';

const DT = 0.05;
// Run for some seconds. Returns how often the lantern became full.
function run(breath, seconds) {
  let fulls = 0;
  for (let i = 0; i < Math.round(seconds / DT); i++) if (breath.step(DT).full) fulls++;
  return fulls;
}
function cycle(breath, inhale = IN, exhale = OUT) {
  breath.hold(true);
  const fulls = run(breath, inhale);
  breath.hold(false);
  return fulls + run(breath, exhale);
}

describe('Lantern Breath', () => {
  test('a hold fills the lantern and a release empties it, both at a calm speed', () => {
    const breath = createBreath();
    breath.hold(true);
    run(breath, IN / 2);
    expect(breath.state.fill).toBeCloseTo(0.5);
    run(breath, IN);
    expect(breath.state.fill).toBe(1);
    breath.hold(false);
    run(breath, OUT / 2);
    expect(breath.state.fill).toBeCloseTo(0.5);
    run(breath, OUT);
    expect(breath.state.fill).toBe(0);
  });

  test('the guide waits for the first hold', () => {
    const breath = createBreath();
    run(breath, 5);
    expect(breath.state).toMatchObject({ guiding: false, guide: 0, warmth: 0 });
  });

  test('the guide grows for the breath in and shrinks for the breath out', () => {
    const breath = createBreath();
    breath.hold(true);
    run(breath, IN / 2);
    expect(breath.state.inhale).toBe(true);
    expect(breath.state.guide).toBeCloseTo(0.5);
    breath.hold(false);
    run(breath, IN / 2 + OUT / 2);
    expect(breath.state.inhale).toBe(false);
    expect(breath.state.guide).toBeCloseTo(0.5);
  });

  test('the guide rests after a long time with no touch', () => {
    const breath = createBreath();
    cycle(breath);
    run(breath, REST);
    expect(breath.state).toMatchObject({ guiding: false, guide: 0 });
  });

  test('breaths with the guide make the light warmer', () => {
    const breath = createBreath();
    cycle(breath);
    const first = breath.state.warmth;
    cycle(breath);
    expect(first).toBeGreaterThan(0.2);
    expect(breath.state.warmth).toBeGreaterThan(first);
  });

  test('breaths with the guide make it much warmer than fast taps', () => {
    const calm = createBreath();
    const fast = createBreath();
    for (let i = 0; i < 3; i++) cycle(calm);
    for (let i = 0; i < 30; i++) cycle(fast, 0.5, 0.5);
    expect(calm.state.warmth).toBeGreaterThan(fast.state.warmth * 2);
  });

  test('one tap and then nothing gives almost no warmth', () => {
    const breath = createBreath();
    cycle(breath, 0.2, REST + 5);
    expect(breath.state.warmth).toBeLessThan(0.2);
  });

  test('a full lantern is told one time for each breath', () => {
    const breath = createBreath();
    expect(cycle(breath, IN + 2, OUT)).toBe(1);
    expect(cycle(breath, IN + 2, OUT)).toBe(1);
  });
});
