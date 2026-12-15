import { describe, expect, it } from 'vitest';
import { PATTERNS } from '../../yarn-planet/patterns.js';
import { MAX_STITCHES, dominantColor, focusOf, layoutStitches } from '../../yarn-planet/stitches.js';

const pattern = (id) => PATTERNS.find((p) => p.id === id);
const total = (p) => p.parts.reduce((sum, part) => sum + part.rounds.reduce((s, r) => s + r.n, 0), 0);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe('layoutStitches', () => {
  it.each(PATTERNS.map((p) => p.id))('%s has one stitch for each stitch of its rounds', (id) => {
    const p = pattern(id);
    const stitches = layoutStitches(p);
    expect(stitches.length).toBe(total(p));
    expect(stitches.length).toBeLessThanOrEqual(MAX_STITCHES);
  });

  it.each(PATTERNS.map((p) => p.id))('%s is in build order with real numbers', (id) => {
    const p = pattern(id);
    const stitches = layoutStitches(p);
    let before = [-1, -1, -1];
    for (const s of stitches) {
      const key = [p.parts.findIndex((part) => part.id === s.part), s.round, s.index];
      const later = key[0] > before[0] || (key[0] === before[0] && (key[1] > before[1] || (key[1] === before[1] && key[2] > before[2])));
      expect(later).toBe(true);
      before = key;
      for (const name of ['x', 'y', 'z', 'yaw', 'pitch', 'w', 'h', 'ux', 'uy', 'uz']) expect(Number.isFinite(s[name])).toBe(true);
      expect(s.w).toBeGreaterThan(0);
      expect(s.h).toBeGreaterThan(0);
      expect(Math.hypot(s.ux, s.uy, s.uz)).toBeCloseTo(1, 6);
    }
  });

  it('puts the first round of the root part on its ring', () => {
    const p = pattern('strawberry');
    const first = layoutStitches(p).slice(0, p.parts[0].rounds[0].n);
    for (const s of first) {
      expect(Math.hypot(s.x, s.z)).toBeCloseTo(p.parts[0].rounds[0].r, 6);
      expect(s.y).toBeCloseTo(0, 6);
    }
  });

  it('staggers a round by half a stitch from the one below', () => {
    const p = pattern('pumpkin');
    const stitches = layoutStitches(p);
    const angle = (s) => Math.atan2(s.z, s.x);
    const second = stitches[p.parts[0].rounds[0].n]; // first stitch of round 1
    expect(angle(stitches[0])).toBeCloseTo(0, 6);
    expect(angle(second)).not.toBeCloseTo(0, 3);
  });

  it('uses the main yarn color for T37 and keeps the stripes', () => {
    const tiger = pattern('tiger');
    expect(tiger.name).toBe('T37');
    const stitches = layoutStitches(tiger);
    expect(dominantColor(stitches)).toBe(tiger.parts[0].color);
    expect(new Set(stitches.filter((s) => s.part === 'head').map((s) => s.color)).size).toBe(2);
  });

  it('keeps the notch below the two peaks and the base narrow', () => {
    const stitches = layoutStitches(pattern('heart'));
    const peak = Math.max(...stitches.map((s) => s.y));
    const center = stitches.filter((s) => Math.abs(s.x) < 0.25);
    expect(Math.max(...center.map((s) => s.y))).toBeLessThan(peak - 1);
    expect(stitches.filter((s) => s.y < 0.4).every((s) => Math.abs(s.x) < 1)).toBe(true);
    for (const id of ['lobeL', 'lobeR']) {
      expect(center.some((s) => s.part === id && s.y > peak / 2)).toBe(true);
    }
  });

  it('starts each heart lobe inside the base on its own side', () => {
    const p = pattern('heart');
    const stitches = layoutStitches(p);
    const tip = p.parts[0];
    for (const [id, side] of [['lobeL', 1], ['lobeR', -1]]) {
      const lobe = p.parts.find((part) => part.id === id);
      const top = tip.rounds[lobe.attach.round];
      const origin = { x: side * top.r * lobe.attach.out, y: top.y + lobe.rounds[0].y, z: 0 };
      const first = stitches.find((s) => s.part === id && s.round === 0 && s.index === 0);
      expect(dist(first, origin)).toBeCloseTo(lobe.rounds[0].r, 5);
    }
  });
});

describe('focusOf', () => {
  const stitches = layoutStitches(pattern('bunny'));
  it('has a radius above 0 with no stitches laid', () => {
    expect(focusOf(stitches, 0).radius).toBeGreaterThan(0);
  });
  it('holds every laid stitch', () => {
    const f = focusOf(stitches, stitches.length);
    for (const s of stitches) expect(dist(s, f)).toBeLessThanOrEqual(f.radius + 1e-6);
  });
  it('clamps a count above the length', () => {
    expect(focusOf(stitches, 1e9)).toEqual(focusOf(stitches, stitches.length));
  });
});
