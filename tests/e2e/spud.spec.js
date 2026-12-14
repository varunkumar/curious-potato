import { test, expect } from '@playwright/test';

// Headless Chromium emulates the graphics chip unless it is told not to. Spud then stays flat.
test.use({ launchOptions: async ({ browserName }, use) => use(browserName === 'chromium' ? { args: ['--enable-gpu', '--ignore-gpu-blocklist'] } : {}) });

// Counts the shader draws, and keeps the contexts so that a test can lose one.
const watchWebGL = () => {
  window.draws = 0;
  window.contexts = [];
  const draw = WebGL2RenderingContext.prototype.drawArrays;
  WebGL2RenderingContext.prototype.drawArrays = function (...args) { window.draws += 1; return draw.apply(this, args); };
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const context = get.call(this, type, ...rest);
    if (type === 'webgl2' && context) window.contexts.push(context);
    return context;
  };
};

// The skin color at a point below the mouth, where no face part can be.
const skin = (page) => page.evaluate(() => {
  const canvas = document.querySelector('canvas');
  const r = Math.min(canvas.clientWidth, canvas.clientHeight) * 0.36;
  const ratio = canvas.width / canvas.clientWidth;
  const x = Math.round(canvas.width / 2);
  const y = Math.round((canvas.clientHeight * 0.56 + r * 0.6) * ratio);
  return [...canvas.getContext('2d').getImageData(x, y, 1, 1).data];
});

const expectPotato = async (page) => {
  await expect.poll(async () => (await skin(page))[3]).toBe(255);
  const [red, green, blue] = await skin(page);
  expect(red).toBeGreaterThan(green);
  expect(green).toBeGreaterThan(blue);
};

let errors;
test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
});
test.afterEach(() => expect(errors).toEqual([]));

test('Spud is 3D, and is drawn again only when the pose changes', async ({ page }) => {
  await page.addInitScript(watchWebGL);
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => window.draws)).toBeGreaterThan(0);
  await expectPotato(page);

  const before = await page.evaluate(() => window.draws);
  await page.waitForTimeout(1000);
  // Sixty frames passed. A blink needs about ten draws at most.
  expect(await page.evaluate(() => window.draws) - before).toBeLessThan(15);

  const still = await page.evaluate(() => window.draws);
  await page.mouse.move(5, 5);
  await expect.poll(() => page.evaluate(() => window.draws)).toBeGreaterThan(still);
});

test('without WebGL2 Spud is drawn flat', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return type === 'webgl2' ? null : get.call(this, type, ...rest);
    };
  });
  await page.goto('/');
  await expectPotato(page);
});

test('Spud stays on screen when the graphics context is lost, and comes back', async ({ page }) => {
  await page.addInitScript(watchWebGL);
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => window.draws)).toBeGreaterThan(0);

  await page.evaluate(() => {
    window.loser = window.contexts[0].getExtension('WEBGL_lose_context');
    window.loser.loseContext();
  });
  await page.mouse.move(5, 5);
  await page.waitForTimeout(200);
  await expectPotato(page);

  const lost = await page.evaluate(() => window.draws);
  await page.evaluate(() => window.loser.restoreContext());
  await expect.poll(() => page.evaluate(() => window.draws)).toBeGreaterThan(lost);
});
