import { describe, expect, it } from 'vitest';
import { PATTERNS, validatePattern } from '../../yarn-planet/patterns.js';

const IDS = ['strawberry', 'mushroom', 'carrot', 'cupcake', 'pumpkin', 'bunny', 'doll', 'keychain', 'heart', 'tiger', 'unicorn', 'dragon', 'owl', 'penguin', 'santa'];
const part = (over = {}) => ({ id: 'a', color: '#ff0000', rounds: [{ n: 6, r: 1, y: 0 }, { n: 12, r: 2, y: 1 }], ...over });
const make = (...parts) => ({ id: 'x', name: 'X', icon: 'M0 0', parts });

describe('PATTERNS', () => {
  it('has all objects in order', () => {
    expect(PATTERNS.map((p) => p.id)).toEqual(IDS);
  });
  it.each(IDS)('%s is valid', (id) => {
    const pattern = PATTERNS.find((p) => p.id === id);
    expect(validatePattern(pattern)).toEqual([]);
    expect(pattern.name).toBeTruthy();
    expect(pattern.icon).toBeTruthy();
  });
  it('gives each root part no attach', () => {
    for (const p of PATTERNS) expect(p.parts[0].attach).toBeUndefined();
  });
});

describe('validatePattern', () => {
  it('accepts a simple pattern', () => {
    expect(validatePattern(make(part()))).toEqual([]);
  });
  it('rejects a first round outside 4 to 8', () => {
    expect(validatePattern(make(part({ rounds: [{ n: 3, r: 1, y: 0 }] }))).length).toBe(1);
    expect(validatePattern(make(part({ rounds: [{ n: 9, r: 1, y: 0 }] }))).length).toBe(1);
  });
  it('rejects a round above double or below half of the one before', () => {
    expect(validatePattern(make(part({ rounds: [{ n: 6, r: 1, y: 0 }, { n: 13, r: 1, y: 1 }] }))).length).toBe(1);
    expect(validatePattern(make(part({ rounds: [{ n: 12, r: 1, y: 0 }, { n: 5, r: 1, y: 1 }] }))).length).toBeGreaterThan(0);
  });
  it('rejects an attach to a part that is not earlier', () => {
    const child = part({ id: 'b', attach: { to: 'c', round: 0, yaw: 0, tilt: 0 } });
    expect(validatePattern(make(part(), child, part({ id: 'c', attach: { to: 'a', round: 0, yaw: 0, tilt: 0 } }))).length).toBe(1);
    expect(validatePattern(make(part(), part({ id: 'b', attach: { to: 'zzz', round: 0, yaw: 0, tilt: 0 } }))).length).toBe(1);
  });
  it('rejects an attach round that is out of range', () => {
    const child = part({ id: 'b', attach: { to: 'a', round: 2, yaw: 0, tilt: 0 } });
    expect(validatePattern(make(part(), child)).length).toBe(1);
  });
  it('rejects a color that is not #rrggbb', () => {
    expect(validatePattern(make(part({ color: 'red' }))).length).toBe(1);
    expect(validatePattern(make(part({ color: '#fff' }))).length).toBe(1);
  });
});
