import { test, expect } from '@playwright/test';

// Headless Chromium emulates the graphics chip unless it is told not to. The marbles then stay flat.
test.use({ launchOptions: async ({ browserName }, use) => use(browserName === 'chromium' ? { args: ['--enable-gpu', '--ignore-gpu-blocklist'] } : {}) });

// Counts the 3D draws, and keeps the context so that a test can lose it.
const watch = () => {
  window.draws = 0;
  const draw = WebGL2RenderingContext.prototype.drawArraysInstanced;
  WebGL2RenderingContext.prototype.drawArraysInstanced = function (...args) {
    window.draws += 1;
    window.layer = this;
    return draw.apply(this, args);
  };
};

test('the marbles and lines are 3D, and turn flat while the context is lost', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning' && m.text().includes('flat')) errors.push(m.text()); });
  await page.addInitScript(watch);
  await page.goto('/marble-rain/');
  await expect.poll(() => page.evaluate(() => window.draws)).toBeGreaterThan(10);
  expect(await page.evaluate(() => window.layer.getError())).toBe(0);
  await expect(page.locator('canvas')).toHaveCount(2);

  // The colour at the middle of the first line, on the canvas of the toy.
  const onToy = () => page.evaluate(() => {
    const canvas = document.querySelector('canvas:not([aria-hidden])');
    const rise = Math.min(0.5 * canvas.clientWidth * 0.22, canvas.clientHeight * 0.18);
    const scale = canvas.width / canvas.clientWidth;
    const x = canvas.clientWidth * 0.37;
    const y = canvas.clientHeight * 0.42 + rise / 2;
    return canvas.getContext('2d').getImageData(x * scale, y * scale, 1, 1).data[3];
  });
  await expect.poll(onToy).toBe(0); // a marble can pass this place

  await page.evaluate(() => {
    window.loser = window.layer.getExtension('WEBGL_lose_context');
    window.loser.loseContext();
  });
  await expect.poll(onToy).toBe(255);

  const lost = await page.evaluate(() => window.draws);
  await page.evaluate(() => window.loser.restoreContext());
  await expect.poll(() => page.evaluate(() => window.draws)).toBeGreaterThan(lost);
  await expect.poll(onToy).toBe(0);
  expect(errors).toEqual([]);
});
