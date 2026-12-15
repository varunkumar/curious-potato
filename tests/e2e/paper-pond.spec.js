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
  // A picture of open water behind the pond, where no boat floats. Spud blinks in a boat, so no boat is in the clip.
  const { width, height } = page.viewportSize();
  const clip = { x: width * 0.5 - 70, y: height * 0.22 - 70, width: 140, height: 140 };
  // A slow phone fades the first ripple in more time, and it can step the picture size down. So wait until
  // three pictures in a row match. Then the pond is still. It fails if the pond never stops moving.
  let last = await page.screenshot({ clip });
  let same = 0;
  await expect.poll(async () => {
    await page.waitForTimeout(700);
    const next = await page.screenshot({ clip });
    same = next.equals(last) ? same + 1 : 0;
    last = next;
    return same >= 3;
  }, { timeout: 30000 }).toBe(true);
});

test('the 3D view draws the pond', async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator('body')).toHaveAttribute('data-view', 'gl');
  await tap(page);
  await expect.poll(() => starts(page)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('without WebGL2 the flat view stays', async ({ page }) => {
  await open(page, { noGl: true });
  await expect(page.locator('body')).toHaveAttribute('data-view', 'flat');
});

test('a lost context gives the flat view, and a restored one gives 3D again', async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator('body')).toHaveAttribute('data-view', 'gl');
  await page.evaluate(() => {
    const gl = document.querySelector('canvas[data-layer="gl"]').getContext('webgl2');
    window.__lose = gl.getExtension('WEBGL_lose_context');
    window.__lose.loseContext();
  });
  await expect(page.locator('body')).toHaveAttribute('data-view', 'flat');
  await tap(page);
  await expect.poll(() => starts(page)).toBeGreaterThan(0);
  await page.evaluate(() => window.__lose.restoreContext());
  await expect(page.locator('body')).toHaveAttribute('data-view', 'gl');
  expect(errors).toEqual([]);
});

test('the sun button switches between sunset and sunrise, in 3D and flat', async ({ page }) => {
  for (const noGl of [false, true]) {
    const errors = await open(page, { noGl });
    const sun = page.getByRole('button', { name: /show sunrise|show sunset/i });
    await expect(sun).toBeVisible();
    const first = await sun.getAttribute('aria-label');
    await sun.click();
    const second = await sun.getAttribute('aria-label');
    expect(second).not.toBe(first);
    await sun.click();
    await expect(sun).toHaveAttribute('aria-label', first);
    await page.waitForTimeout(300);
    expect(errors).toEqual([]);
  }
});

// With reduced motion the pond is still. A ripple then changes the picture of the water.
// Each clip is far from Spud, who turns round on a touch. A tap on the sky or the far water ripples the far edge of the pond.
const TOUCHES = [
  ['the sky', 0.03, { y: 0.1, h: 0.25 }],
  ['the far water', 0.3, { y: 0.3, h: 0.2 }],
  ['the near water', 0.95, { y: 0.8, h: 0.2 }],
];
for (const [name, y, area] of TOUCHES) {
  test(`a tap on ${name} makes a ripple that shows`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors = await open(page);
    await expect(page.locator('body')).toHaveAttribute('data-view', 'gl');
    const { width, height } = page.viewportSize();
    const clip = { x: 0, y: height * area.y, width, height: height * area.h };
    let last = await page.screenshot({ clip });
    let same = 0;
    await expect.poll(async () => {
      await page.waitForTimeout(500);
      const next = await page.screenshot({ clip });
      same = next.equals(last) ? same + 1 : 0;
      last = next;
      return same >= 3;
    }, { timeout: 30000 }).toBe(true);
    await page.mouse.click(width * 0.5, height * y);
    await expect.poll(async () => !(await page.screenshot({ clip })).equals(last), { timeout: 5000 }).toBe(true);
    expect(errors).toEqual([]);
  });
}

test('Spud shows his back, and turns round when the pond is touched', async ({ page }) => {
  await open(page);
  await expect(page.locator('body')).toHaveAttribute('data-view', 'gl');
  const { width, height } = page.viewportSize();
  await page.waitForTimeout(800);
  await page.mouse.click(width * 0.5, height * 0.9);
  await page.waitForTimeout(600);
  const front = await page.screenshot();
  await page.waitForTimeout(4500);
  const back = await page.screenshot();
  expect(back.equals(front)).toBe(false);
});
