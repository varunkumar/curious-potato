import { describe, it, expect } from 'vitest';
import { colors } from '../../shared/colors.js';
import { NOTES } from '../../jelly-choir/choir.js';

function hue(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const max = Math.max(r, g, b);
  const range = max - Math.min(r, g, b);
  const h = max === r ? (g - b) / range : max === g ? 2 + (b - r) / range : 4 + (r - g) / range;
  return (h * 60 + 360) % 360;
}

describe('blob colors and notes', () => {
  it('goes through the rainbow, red to violet, as the notes go up', () => {
    // red, orange, yellow, green, teal, blue, violet. Red can be on each side of 0.
    const bands = [[-20, 15], [20, 40], [45, 65], [90, 150], [160, 185], [200, 235], [260, 300]];
    expect(colors.blobs).toHaveLength(NOTES.length);
    colors.blobs.forEach((color, i) => {
      const h = i === 0 && hue(color) > 300 ? hue(color) - 360 : hue(color);
      expect(h, `${color} for note ${i + 1}`).toBeGreaterThanOrEqual(bands[i][0]);
      expect(h, `${color} for note ${i + 1}`).toBeLessThanOrEqual(bands[i][1]);
    });
    expect([...NOTES].sort((a, b) => a - b)).toEqual(NOTES);
  });
});
