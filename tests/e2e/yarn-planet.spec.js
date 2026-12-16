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

// The stitch sound has a gap time. The gap must not start when the page loads.
test('a swipe just after the page loads makes a sound', async ({ page }) => {
  await page.addInitScript(() => { performance.now = () => 100; });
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
  await expect(page.locator('.name text')).toHaveText('Strawberry');
  await swipe(page);
  await expect.poll(() => laid(page)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Heart' }).click();
  await expect(canvas).toHaveAttribute('data-object', 'heart');
  await expect(page.locator('.name text')).toHaveText('Heart');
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

async function finish(page) {
  await page.getByRole('button', { name: 'Finish toy' }).click();
  await expect(page.locator('canvas[data-layer="2d"]')).toHaveAttribute('data-done', 'true');
}

test('a finished piece plays the end tune', async ({ page }) => {
  test.setTimeout(90000);
  await open(page, { query: '?object=keychain' });
  // Note how many sounds had played when the piece became finished.
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas[data-layer="2d"]');
    new MutationObserver(() => {
      if (canvas.dataset.done === 'true' && window.__atDone === undefined) window.__atDone = window.__starts;
    }).observe(canvas, { attributes: true, attributeFilter: ['data-done'] });
  });
  await finish(page);
  await page.waitForTimeout(1500);
  expect((await starts(page)) - (await page.evaluate(() => window.__atDone))).toBeGreaterThanOrEqual(7);
});

test('with reduced motion, a finished piece stands still', async ({ page }) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, { query: '?object=keychain' });
  await finish(page);
  await page.waitForTimeout(2500); // the tune ends
  const first = await page.screenshot();
  await page.waitForTimeout(400);
  expect((await page.screenshot()).equals(first)).toBe(true);
});

test('a lost 3D context shows the flat view, keeps the work and comes back', async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator('body')).toHaveAttribute('data-view', 'gl');
  await swipe(page);
  await expect.poll(() => laid(page)).toBeGreaterThan(0);
  const kept = await laid(page);
  await page.locator('canvas[data-layer="gl"]').evaluate((c) => {
    window.__lose = c.getContext('webgl2').getExtension('WEBGL_lose_context');
    window.__lose.loseContext();
  });
  await expect(page.locator('body')).toHaveAttribute('data-view', 'flat');
  expect(await laid(page)).toBeGreaterThanOrEqual(kept);
  await page.evaluate(() => window.__lose.restoreContext());
  await expect(page.locator('body')).toHaveAttribute('data-view', 'gl');
  expect(await laid(page)).toBeGreaterThanOrEqual(kept);
  expect(errors).toEqual([]);
});

// How many pixels differ between two screenshots.
const changedPixels = (page, a, b) => page.evaluate(async ([x, y]) => {
  const load = async (b64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${b64}`;
    await image.decode();
    const copy = document.createElement('canvas');
    copy.width = image.width;
    copy.height = image.height;
    const ctx = copy.getContext('2d');
    ctx.drawImage(image, 0, 0);
    return ctx.getImageData(0, 0, image.width, image.height).data;
  };
  const [first, second] = [await load(x), await load(y)];
  let count = 0;
  for (let i = 0; i < first.length; i += 4) {
    if (Math.abs(first[i] - second[i]) + Math.abs(first[i + 1] - second[i + 1]) + Math.abs(first[i + 2] - second[i + 2]) > 40) count++;
  }
  return count;
}, [a.toString('base64'), b.toString('base64')]);

for (const [width, height] of [[320, 568], [568, 320]]) {
  test(`at ${width} x ${height} the yarn shows on the screen`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    await expect(page.locator('body')).toHaveAttribute('data-view', 'gl');
    await page.locator('canvas[data-layer="2d"]').evaluate((c) => { c.style.opacity = '0'; });
    const before = await page.screenshot();
    for (let i = 0; i < 4; i++) { // lay several rounds
      await swipe(page);
      await page.waitForTimeout(300);
    }
    await page.waitForTimeout(400);
    expect(await changedPixels(page, before, await page.screenshot())).toBeGreaterThan(width * height * 0.01);
  });
}

test('the turn button makes stitches with no swipe, and turns off again', async ({ page }) => {
  const errors = await open(page);
  const button = page.getByRole('button', { name: 'Turn by itself' });
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => laid(page), { timeout: 15000 }).toBeGreaterThan(5);
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await page.waitForTimeout(700); // the backlog winds off
  const stopped = await laid(page);
  await page.waitForTimeout(700);
  expect(await laid(page)).toBe(stopped);
  expect(errors).toEqual([]);
});

test('Finish stops automatic rotation and leaves T37 still', async ({ page }) => {
  const errors = await open(page, { query: '?object=tiger' });
  const canvas = page.locator('canvas[data-layer="2d"]');
  await expect(page.locator('.name text')).toHaveText('T37');
  await page.getByRole('button', { name: 'Turn by itself' }).click();
  await expect.poll(() => laid(page)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Finish toy' }).click();
  await expect(canvas).toHaveAttribute('data-done', 'true');
  await expect(canvas).toHaveAttribute('data-auto', 'false');
  const still = await page.screenshot();
  await page.waitForTimeout(800);
  expect((await page.screenshot()).equals(still)).toBe(true);
  await page.getByRole('button', { name: 'Heart' }).click();
  await expect(page.getByRole('button', { name: 'Finish toy' })).toBeEnabled();
  expect(await laid(page)).toBe(0);
  expect(errors).toEqual([]);
});
