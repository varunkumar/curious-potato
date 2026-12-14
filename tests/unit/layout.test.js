import { test, expect } from 'vitest';
import { layout } from '../../jelly-choir/layout.js';

test.each([[320, 568], [568, 320], [390, 844], [844, 390], [800, 801], [1440, 900]])('fits %i x %i', (w, h) => {
  const { blobs, spud } = layout(w, h);
  const all = [...blobs, spud];
  expect(blobs).toHaveLength(7);
  for (const c of all) {
    expect(c.x - c.r).toBeGreaterThanOrEqual(0);
    expect(c.x + c.r).toBeLessThanOrEqual(w);
    expect(c.y - c.r).toBeGreaterThanOrEqual(0);
    expect(c.y + c.r).toBeLessThanOrEqual(h);
    for (const [bx, by] of [[36, 36], [w - 36, 36]]) {
      expect(Math.hypot(c.x - bx, c.y - by)).toBeGreaterThan(c.r + 24);
    }
  }
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => {
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r);
  }));
  for (const b of blobs) expect(b.r).toBeGreaterThanOrEqual(30);
});
