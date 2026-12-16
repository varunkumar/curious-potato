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
