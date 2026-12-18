import { test, expect } from '@playwright/test';
import { layout } from '../../jelly-choir/layout.js';
import { composeLayout } from '../../jelly-choir/staff.js';

// Count oscillator starts to know that a note played.
async function open(page) {
  await page.addInitScript(() => {
    // These tests count the sounds of the melody, so the layers are off.
    localStorage.setItem('cp-chords', '0');
    localStorage.setItem('cp-beat', '0');
    window.__starts = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      window.__starts++;
      return start.apply(this, args);
    };
  });
  await page.goto('/jelly-choir/');
}
const starts = (page) => page.evaluate(() => window.__starts);
const spots = (page) => {
  const { width, height } = page.viewportSize();
  return layout(width, composeLayout(width, height).stage).blobs;
};
const tap = (page, isMobile, { x, y }) =>
  (isMobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));

test('a tap on a blob makes sound, and mute stops it', async ({ page, isMobile }) => {
  await open(page);
  const blobs = spots(page);
  await tap(page, isMobile, blobs[0]);
  await expect.poll(() => starts(page)).toBeGreaterThan(0);
  const mute = page.getByRole('button', { name: 'Mute' });
  await mute.click();
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  const before = await starts(page);
  await tap(page, isMobile, blobs[1]);
  expect(await starts(page)).toBe(before);
  await page.reload();
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
});

test('the page shows no text, has a home link and has no errors', async ({ page, isMobile }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await open(page);
  for (const spot of spots(page)) await tap(page, isMobile, spot);
  await expect.poll(() => starts(page)).toBeGreaterThanOrEqual(14);
  expect(errors).toEqual([]);
  // The only words on the page are times.
  expect(await page.evaluate(() => { document.querySelectorAll('.sr-only').forEach((e) => e.remove()); return document.body.innerText; })).toMatch(/^[\d:/\s]*$/);
  await page.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL('/');
});

test('loads only its own code', async ({ page }) => {
  const scripts = [];
  page.on('request', (r) => { if (r.resourceType() === 'script') scripts.push(r.url()); });
  await page.goto('/jelly-choir/');
  await page.waitForLoadState('networkidle');
  expect(scripts.some((url) => url.includes('/assets/jelly-choir-'))).toBe(true);
  expect(scripts.some((url) => url.includes('/assets/home-'))).toBe(false);
});

test('the toy stays out of the notch area', async ({ page, isMobile, browserName }) => {
  // Only Chromium can emulate safe-area insets.
  test.skip(browserName !== 'chromium' || isMobile);
  await page.setViewportSize({ width: 844, height: 390 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: 47, right: 47, bottom: 21 } });
  await open(page);
  expect(await page.locator('canvas').boundingBox()).toEqual({ x: 47, y: 0, width: 750, height: 369 });
  const first = layout(750, composeLayout(750, 369).stage).blobs[0];
  await page.mouse.click(47 + first.x, first.y);
  await expect.poll(() => starts(page)).toBeGreaterThan(0);
});

test('a note in the colour of the blob flies up from a tap', async ({ page, isMobile }) => {
  await open(page);
  const spot = spots(page)[0];
  // Count pixels with the colour of the first blob in a band well above it.
  const above = () => page.evaluate(({ x, y, r }) => {
    const canvas = document.querySelector('canvas');
    const scale = canvas.width / canvas.clientWidth;
    const { data } = canvas.getContext('2d').getImageData(
      (x - r) * scale, (y - r * 2.6) * scale, r * 2 * scale, r * 1.2 * scale);
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] > 40 && Math.abs(data[i] - 255) < 8 && Math.abs(data[i + 1] - 93) < 8 && Math.abs(data[i + 2] - 115) < 8) count++;
    }
    return count;
  }, spot);
  expect(await above()).toBe(0);
  await tap(page, isMobile, spot);
  await expect.poll(above, { intervals: [50] }).toBeGreaterThan(20);
  await expect.poll(above).toBe(0);
});
