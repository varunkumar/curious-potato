import { describe, expect, it } from 'vitest';
import { PATTERNS } from '../../yarn-planet/patterns.js';
import { layoutStitches } from '../../yarn-planet/stitches.js';
import { MAX_ROUNDS_PER_SECOND, createWork } from '../../yarn-planet/work.js';

const TURN = 2 * Math.PI;
const stitches = layoutStitches(PATTERNS.find((p) => p.id === 'strawberry'));
const sizes = []; // the stitch count of each round, in build order
for (const s of stitches) {
  if (s.index === 0) sizes.push(0);
  sizes[sizes.length - 1]++;
}

describe('createWork', () => {
  it('can finish a partial round and stay complete', () => {
    const work = createWork(stitches);
    work.spin(TURN / 2, 1);
    work.finish();
    expect(work.done).toBe(true);
    expect(work.laid).toBe(work.total);
    expect(work.spin(TURN, 1)).toBe(0);
  });

  it('lays one round for one turn', () => {
    const work = createWork(stitches);
    expect(work.total).toBe(stitches.length);
    expect(work.spin(TURN, 1)).toBe(sizes[0]);
    expect(work.laid).toBe(sizes[0]);
    expect(work.done).toBe(false);
  });

  it('lays at most the speed cap for a huge spin', () => {
    const work = createWork(stitches);
    const cap = sizes.slice(0, MAX_ROUNDS_PER_SECOND).reduce((a, b) => a + b, 0);
    expect(work.spin(100 * TURN, 1)).toBe(cap);
    expect(work.laid).toBe(cap);
  });

  it('ends at the total and then lays nothing', () => {
    const work = createWork(stitches);
    let sum = 0;
    for (let i = 0; i < 200; i++) sum += work.spin(1e6, 1);
    expect(sum).toBe(stitches.length);
    expect(work.laid).toBe(work.total);
    expect(work.done).toBe(true);
    expect(work.spin(TURN, 1)).toBe(0);
  });

  it('counts a spin in the other direction the same way', () => {
    expect(createWork(stitches).spin(-TURN, 1)).toBe(createWork(stitches).spin(TURN, 1));
  });

  it.each([[0, 1], [NaN, 1], [Infinity, 1], [-Infinity, 1], [TURN, 0], [TURN, NaN], [TURN, -1]])('lays nothing for spin %s and dt %s', (radians, dt) => {
    const work = createWork(stitches);
    expect(work.spin(radians, dt)).toBe(0);
    expect(work.laid).toBe(0);
  });

  it('adds up small spins as one big spin', () => {
    const small = createWork(stitches);
    let sum = 0;
    for (let i = 0; i < 10; i++) sum += small.spin(0.37, 1);
    const big = createWork(stitches);
    expect(sum).toBe(big.spin(3.7, 1));
    expect(small.laid).toBe(big.laid);
  });

  it('lays the stitches of a round across a round boundary with no gap', () => {
    const work = createWork(stitches);
    const first = work.spin(TURN * 0.9, 1);
    const second = work.spin(TURN * 0.2, 1);
    expect(first + second).toBe(work.laid);
    expect(work.laid).toBeGreaterThan(sizes[0]);
    expect(work.laid).toBeLessThan(sizes[0] + sizes[1]);
  });
});
