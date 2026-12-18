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

// A picture of a small place on the left, away from the rain of the cloud.
const spot = (page) => {
  const { width, height } = page.viewportSize();
  return page.screenshot({ clip: { x: width * 0.15, y: height * 0.8 - 12, width: 24, height: 24 } });
};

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
  expect((await page.evaluate(() => { document.querySelectorAll('.sr-only').forEach((e) => e.remove()); return document.body.innerText; })).trim()).toBe('');
});

test('a drag draws a line, and clear removes all lines', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Clear' }).click();
  const { width, height } = page.viewportSize();
  const y = height * 0.8;
  await page.waitForTimeout(100);
  const empty = await spot(page);
  await draw(page, { x: width * 0.1, y }, { x: width * 0.6, y });
  await expect.poll(async () => (await spot(page)).equals(empty)).toBe(false);
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect.poll(async () => (await spot(page)).equals(empty)).toBe(true);
});

test('loads only its own code, and the home button goes back', async ({ page }) => {
  const scripts = [];
  page.on('request', (r) => { if (r.resourceType() === 'script') scripts.push(r.url()); });
  await page.goto('/marble-rain/');
  await page.waitForLoadState('networkidle');
  expect(scripts.some((url) => url.includes('/assets/marble-rain-'))).toBe(true);
  expect(scripts.some((url) => /\/assets\/(home|jelly-choir)-/.test(url))).toBe(false);
  await page.getByRole('link', { name: 'Home' }).click();
  await expect(page).toHaveURL('/');
});
