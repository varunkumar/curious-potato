import { test, expect } from '@playwright/test';

test('a gear path opens a flower and a gap closes it', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/gear-garden/');
  const board = page.locator('canvas');
  const { width, height } = await board.boundingBox();
  const scale = Math.min(width / 430, (height - 72) / 565);
  const at = (x, y) => ({
    x: width / 2 + (x - 215) * scale,
    y: 68 + (height - 68) / 2 + (y - 282.5) * scale,
  });
  const press = position => isMobile ? board.tap({ position }) : board.click({ position });
  await board.dragTo(board, { sourcePosition: at(105, 487), targetPosition: at(65, 245) });
  await press(at(65, 145));
  await expect(board).toHaveAccessibleName(/3 gears, 1 open/);
  await press(at(65, 245));
  await expect(board).toHaveAccessibleName(/2 gears, 0 open/);
});

for (const mode of ['missing', 'lost']) {
  test(`the garden stays playable with a ${mode} WebGL context`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 430, height: 637 });
    await page.addInitScript(mode => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (type === 'webgl2' && mode === 'missing') return null;
        const context = get.call(this, type, ...args);
        if (type === 'webgl2') window.gl = context;
        return context;
      };
    }, mode);
    await page.goto('/gear-garden/');
    const board = page.locator('canvas');
    const slab = () => board.evaluate(canvas =>
      canvas.getContext('2d').getImageData(112 * canvas.width / 430, 260 * canvas.height / 637, 1, 1).data[3]);
    if (mode === 'lost') {
      await expect.poll(slab).toBe(255);
      await page.evaluate(() => {
        window.loss = window.gl.getExtension('WEBGL_lose_context');
        window.loss.loseContext();
      });
    }
    await expect.poll(slab).toBe(0);
    await board.click({ position: { x: 65, y: 313 } });
    await expect(board).toHaveAccessibleName(/2 gears/);
    if (mode === 'lost') {
      await page.evaluate(() => window.loss.restoreContext());
      await expect.poll(slab).toBe(255);
    }
  });
}

test('rotate on both axes and return to the same gears', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/gear-garden/');
  const board = page.locator('canvas');
  const button = page.getByRole('button', { name: 'Rotate garden' });
  const { width, height } = await board.boundingBox();
  const x = width / 2, y = height / 2;
  const scale = Math.min(width / 430, (height - 72) / 565);
  await board.click({ position: { x: x - 50 * scale, y: y + 34 - 37.5 * scale } });
  await expect(board).toHaveAccessibleName(/2 gears/);
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  const front = await board.screenshot();
  for (const [dx, dy] of [[1, 0], [0, 1]]) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx * 80, y + dy * 80);
    expect((await board.screenshot()).equals(front)).toBe(false);
    await page.mouse.move(x, y);
    await page.mouse.up();
  }
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(board).toHaveAccessibleName(/2 gears/);
});

test('drag the handle to turn a connected gear with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 430, height: 637 });
  await page.goto('/gear-garden/');
  const board = page.locator('canvas');
  await board.click({ position: { x: 165, y: 405 } });
  const neighbor = () => page.screenshot({ clip: { x: 115, y: 355, width: 100, height: 100 } });
  const before = await neighbor();
  await page.mouse.move(96, 419);
  await page.mouse.down();
  await page.mouse.move(85, 382, { steps: 6 });
  await page.mouse.up();
  expect((await neighbor()).equals(before)).toBe(false);
  await expect(board).toHaveAccessibleName(/2 gears/);
});
