import { test, expect } from '@playwright/test';

async function open(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/lantern-breath/');
  // Wait for the first picture. A screenshot before it has no lantern.
  await page.waitForFunction(() => {
    const canvas = document.querySelector('canvas');
    return canvas.getContext('2d').getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data[3] > 0;
  });
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  return errors;
}

// The top half, where the lantern floats. Spud, who blinks, is below it.
function sky(page) {
  const { width, height } = page.viewportSize();
  return page.screenshot({ clip: { x: 0, y: height * 0.15, width, height: height * 0.5 } });
}

test('a hold fills the lantern, with no errors', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await open(page);
  await expect(page.getByRole('img', { name: /lantern/i })).toBeVisible();
  const before = await sky(page);
  const { width, height } = page.viewportSize();
  await page.mouse.move(width / 2, height / 2);
  await page.mouse.down();
  await page.waitForTimeout(1500);
  expect((await sky(page)).equals(before)).toBe(false);
  await page.mouse.up();
  expect(errors).toEqual([]);
});

test('with reduced motion an untouched lantern does not move', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  const before = await sky(page);
  await page.waitForTimeout(1200);
  expect((await sky(page)).equals(before)).toBe(true);
});

test('the paper lantern stays visible when WebGL stops and starts', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, options) {
      const context = get.call(this, type, options);
      if (type === 'webgl2' && options?.antialias) window.lampContext = context;
      return context;
    };
  });
  const errors = await open(page);
  const before = await sky(page);
  await page.evaluate(() => {
    window.loss = window.lampContext.getExtension('WEBGL_lose_context');
    window.loss.loseContext();
  });
  await expect.poll(async () => (await sky(page)).equals(before)).toBe(false);
  const center = await page.locator('canvas').evaluate(canvas =>
    canvas.getContext('2d').getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data[3]);
  expect(center).toBe(255);
  await page.evaluate(() => window.loss.restoreContext());
  await expect.poll(async () => (await sky(page)).equals(before)).toBe(true);
  expect(errors).toEqual([]);
});
