import { test, expect } from '@playwright/test';

// Count oscillator starts to know that a sound played.
async function open(page, { noGl = false } = {}) {
  await page.addInitScript((removeGl) => {
    window.__starts = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      window.__starts++;
      return start.apply(this, args);
    };
    if (removeGl) delete window.WebGL2RenderingContext;
  }, noGl);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/paper-pond/');
  return errors;
}
const starts = (page) => page.evaluate(() => window.__starts);

async function tap(page) {
  const { width, height } = page.viewportSize();
  await page.mouse.click(width / 2, height / 2);
}

test('Paper Pond loads with no errors', async ({ page }) => {
  const errors = await open(page);
  await expect(page.getByRole('img', { name: /pond/i })).toBeVisible();
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
});

test('a tap makes a sound', async ({ page }) => {
  await open(page);
  await tap(page);
  await expect.poll(() => starts(page)).toBeGreaterThan(0);
});

test('the pond works without WebGL2', async ({ page }) => {
  const errors = await open(page, { noGl: true });
  await tap(page);
  await expect.poll(() => starts(page)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('a still pond with reduced motion does not move', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.waitForTimeout(3500); // the first small ripple fades fast
  // A picture of the empty boat at 30% and 35% of the pond. Spud blinks in the other boat, so it is not in the clip.
  const { width, height } = page.viewportSize();
  const clip = { x: width * 0.3 - 70, y: height * 0.35 - 70, width: 140, height: 140 };
  const first = await page.screenshot({ clip });
  await page.waitForTimeout(700);
  expect(await page.screenshot({ clip })).toEqual(first);
});
