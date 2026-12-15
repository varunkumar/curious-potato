import { test, expect } from '@playwright/test';

// Count oscillator starts to know that a sound played.
async function open(page, { noGl = false, query = '' } = {}) {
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
  await page.goto(`/yarn-planet/${query}`);
  return errors;
}
const starts = (page) => page.evaluate(() => window.__starts);
const laid = (page) => page.locator('canvas[data-layer="2d"]').evaluate((c) => Number(c.dataset.laid));

async function swipe(page) {
  const { width, height } = page.viewportSize();
  await page.mouse.move(width * 0.25, height * 0.4);
  await page.mouse.down();
  await page.mouse.move(width * 0.75, height * 0.4, { steps: 20 });
  await page.mouse.up();
}

test('Yarn Planet loads with no errors', async ({ page }) => {
  const errors = await open(page);
  await expect(page.getByRole('img', { name: /crochet/i })).toBeVisible();
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
  expect(await laid(page)).toBe(0);
});

test('a swipe lays stitches and makes a sound', async ({ page }) => {
  await open(page);
  await swipe(page);
  await expect.poll(() => laid(page)).toBeGreaterThan(0);
  await expect.poll(() => starts(page)).toBeGreaterThan(0);
});

test('the toy works without WebGL2', async ({ page }) => {
  const errors = await open(page, { noGl: true });
  await swipe(page);
  await expect.poll(() => laid(page)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('an object button picks the object and starts clean', async ({ page }) => {
  await open(page);
  const canvas = page.locator('canvas[data-layer="2d"]');
  await expect(canvas).toHaveAttribute('data-object', 'strawberry');
  await swipe(page);
  await expect.poll(() => laid(page)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Heart' }).click();
  await expect(canvas).toHaveAttribute('data-object', 'heart');
  expect(await laid(page)).toBe(0);
  await swipe(page);
  await expect.poll(() => laid(page)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Doll' }).click();
  await expect(canvas).toHaveAttribute('data-object', 'doll');
  expect(await laid(page)).toBe(0);
});

test('?object= starts with that object', async ({ page }) => {
  await open(page, { query: '?object=heart' });
  await expect(page.locator('canvas[data-layer="2d"]')).toHaveAttribute('data-object', 'heart');
  await expect(page.getByRole('button', { name: 'Heart' })).toHaveAttribute('aria-pressed', 'true');
});

test('an unknown object falls back to the strawberry', async ({ page }) => {
  const errors = await open(page, { query: '?object=nope' });
  await expect(page.locator('canvas[data-layer="2d"]')).toHaveAttribute('data-object', 'strawberry');
  expect(errors).toEqual([]);
});

test('with WebGL2 the toy shows the 3D view and the swipe draws yarn in it', async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator('body')).toHaveAttribute('data-view', 'gl');
  // Look at the 3D layer alone. A WebGL canvas reads back empty outside its frame, so compare screenshots.
  await page.locator('canvas[data-layer="2d"]').evaluate((c) => { c.style.opacity = '0'; });
  const before = await page.screenshot();
  await swipe(page);
  await expect.poll(() => laid(page)).toBeGreaterThan(0);
  await page.waitForTimeout(400); // the new stitches finish their squash
  const after = await page.screenshot();
  expect(after.equals(before)).toBe(false);
  expect(errors).toEqual([]);
});
