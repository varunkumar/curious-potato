import { test, expect } from '@playwright/test';

// Count oscillator starts to know that a line rang.
async function open(page) {
  await page.addInitScript(() => {
    window.__starts = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      window.__starts++;
      return start.apply(this, args);
    };
  });
  await page.goto('/marble-rain/');
}
const starts = (page) => page.evaluate(() => window.__starts);

// Pixels with the colour of a marble or a line, in the part below the cloud.
const painted = (page) => page.evaluate((blobs) => {
  const canvas = document.querySelector('canvas');
  const top = Math.round(canvas.height * 0.3);
  const { data } = canvas.getContext('2d').getImageData(0, top, canvas.width, canvas.height - top);
  let count = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 250 && blobs.some(([r, g, b]) =>
      Math.abs(data[i] - r) < 3 && Math.abs(data[i + 1] - g) < 3 && Math.abs(data[i + 2] - b) < 3)) count++;
  }
  return count;
}, ['ff5d73', 'ffa02e', 'ffe14d', '72e65a', '3fe8d2', '74c4ff', 'dc9cff']
  .map((hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16))));

// Draw with the pointer events that the toy listens to. They work for mouse and touch.
async function draw(page, from, to) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 12 });
  await page.mouse.up();
}

test('after a first touch, the marbles ring the lines with no action', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await open(page);
  await page.getByRole('button', { name: 'Mute' }).click();
  await page.getByRole('button', { name: 'Mute' }).click();
  await expect.poll(() => starts(page), { timeout: 10_000 }).toBeGreaterThan(2);
  expect(errors).toEqual([]);
  expect((await page.locator('body').innerText()).trim()).toBe('');
});

test('a drag draws a line, and clear removes all lines', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Clear' }).click();
  const { width, height } = page.viewportSize();
  const y = height * 0.8;
  await page.waitForTimeout(100);
  const before = await painted(page);
  await draw(page, { x: width * 0.1, y }, { x: width * 0.6, y });
  await expect.poll(() => painted(page)).toBeGreaterThan(before + width);
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect.poll(() => painted(page)).toBeLessThan(width);
});

test('loads only its own code, and the home button goes back', async ({ page }) => {
  const scripts = [];
  page.on('request', (r) => { if (r.resourceType() === 'script') scripts.push(r.url()); });
  await page.goto('/marble-rain/');
  await page.waitForLoadState('networkidle');
  expect(scripts.some((url) => url.includes('/assets/marble-rain-'))).toBe(true);
  expect(scripts.some((url) => /\/assets\/(home|jelly-choir)-/.test(url))).toBe(false);
  await page.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL(/:8791\/$/);
});
