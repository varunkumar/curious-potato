import { describe, it, expect } from 'vitest';
import { composeLayout, lineY, noteAt, xOf, timeAt, pick, maxScroll, clock, onRuler } from '../../jelly-choir/staff.js';
import { layout } from '../../jelly-choir/layout.js';

describe('staff', () => {
  it('puts the blobs, the buttons and the lines one under the other', () => {
    for (const [w, h] of [[390, 664], [750, 369], [1440, 900]]) {
      const { stage, bar, staff } = composeLayout(w, h);
      expect(bar.y).toBe(stage);
      expect(staff.y).toBe(bar.y + bar.height);
      expect(staff.y + staff.height).toBe(h);
      expect(staff.height).toBeGreaterThanOrEqual(91);
      expect(stage).toBeGreaterThan(h * 0.5);
    }
  });

  it('uses two button rows only on a narrow screen', () => {
    expect(composeLayout(390, 664).bar.height).toBeGreaterThan(composeLayout(750, 369).bar.height);
  });

  it('has the low note at the bottom, and finds the line under a point', () => {
    const { staff } = composeLayout(390, 664);
    expect(lineY(staff, 0)).toBeGreaterThan(lineY(staff, 6));
    for (let i = 0; i < 7; i++) expect(noteAt(staff, lineY(staff, i) + 3)).toBe(i);
    expect(noteAt(staff, staff.y - 50)).toBe(6);
    expect(noteAt(staff, staff.y + staff.height + 50)).toBe(0);
  });

  it('keeps a strip for the times above the lines', () => {
    const { staff } = composeLayout(390, 664);
    expect(onRuler(staff, staff.y + 4)).toBe(true);
    expect(onRuler(staff, lineY(staff, 6))).toBe(false);
    expect(lineY(staff, 6)).toBeGreaterThan(staff.y + 16);
  });

  it('writes a time as minutes and seconds', () => {
    expect([0, 7.9, 60, 75].map(clock)).toEqual(['0:00', '0:07', '1:00', '1:15']);
  });

  it('uses one button row on a wide screen or a short one', () => {
    for (const [w, h] of [[1440, 900], [568, 320], [844, 390]]) expect(composeLayout(w, h).bar.height).toBe(56);
    for (const [w, h] of [[390, 664], [768, 1024]]) expect(composeLayout(w, h).bar.height).toBe(106);
  });

  it('turns time into position and back, with scroll', () => {
    expect(timeAt(xOf(3.2, 100), 100)).toBeCloseTo(3.2);
    expect(timeAt(0, 0)).toBe(0);
  });

  it('picks the closest note on the same line only', () => {
    const { staff } = composeLayout(390, 664);
    const a = { t: 1, note: 2 };
    const b = { t: 1.2, note: 2 };
    expect(pick([a, b], staff, xOf(1.18, 0), lineY(staff, 2), 0)).toBe(b);
    expect(pick([a, b], staff, xOf(1, 0), lineY(staff, 3), 0)).toBeNull();
    expect(pick([a, b], staff, xOf(3, 0), lineY(staff, 2), 0)).toBeNull();
  });

  it('picks a long note along all of its length', () => {
    const { staff } = composeLayout(390, 664);
    const long = { t: 1, note: 2, beats: 3 };
    expect(pick([long], staff, xOf(1.8, 0), lineY(staff, 2), 0)).toBe(long);
    expect(pick([long], staff, xOf(2.2, 0), lineY(staff, 2), 0)).toBeNull();
  });

  it('scrolls only when the tune is longer than half the screen', () => {
    expect(maxScroll(1, 390)).toBe(0);
    expect(maxScroll(20, 390)).toBeGreaterThan(1000);
  });
});

describe('blobs above the lines', () => {
  const radius = (w, h) => layout(w, composeLayout(w, h).stage).blobs.map((b) => b.r);

  it('never have a negative size, also before the page has its real size', () => {
    for (const [w, h] of [[300, 150], [0, 0], [568, 200]]) {
      for (const r of radius(w, h)) expect(r).toBeGreaterThan(0);
    }
  });

  it('keep three rows and a good size on an upright phone', () => {
    for (const [w, h] of [[390, 664], [375, 629], [320, 568]]) {
      const { blobs } = layout(w, composeLayout(w, h).stage);
      expect(new Set(blobs.map((b) => b.y)).size).toBe(3);
      expect(blobs[0].r).toBeGreaterThanOrEqual(25);
    }
  });

  it('stay large enough to touch on a small phone on its side', () => {
    for (const r of radius(568, 320)) expect(r).toBeGreaterThanOrEqual(20);
  });
});
