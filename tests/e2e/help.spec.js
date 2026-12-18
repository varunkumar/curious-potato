import { test, expect } from '@playwright/test';

const toys = [['/song-bloom/', 'Song Bloom'], ['/key-garden/', 'Key Garden'], ['/jelly-choir/', 'Jelly Choir'], ['/marble-rain/', 'Marble Rain'], ['/paper-pond/', 'Paper Pond'], ['/yarn-planet/', 'Yarn Planet'], ['/lantern-breath/', 'Lantern Breath'], ['/gear-garden/', 'Gear Garden'], ['/stillwing/', 'StillWing']];

for (const [path, name] of toys) {
  test(`${name} has a help panel`, async ({ page }) => {
    await page.goto(path);
    const help = page.getByRole('button', { name: 'Help' });
    const panel = page.getByRole('dialog', { name: `How to play ${name}` });
    await expect(panel).toBeHidden();
    await help.click();
    await expect(panel).toBeVisible();
    expect(await panel.getByRole('listitem').count()).toBeGreaterThan(5);
    await panel.getByRole('button', { name: 'Close' }).click();
    await expect(panel).toBeHidden();

    await help.click();
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();

    await help.click();
    await page.mouse.click(2, 2); // outside the panel
    await expect(panel).toBeHidden();
  });

  for (const [width, height] of [[320, 568], [568, 320]]) test(`${name}: help fits on ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(path);
    const boxes = await page.locator('body > .button').evaluateAll((list) => list.map((b) => b.getBoundingClientRect().toJSON()));
    for (const [i, a] of boxes.entries()) {
      for (const b of boxes.slice(i + 1)) {
        expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true);
      }
    }
    await page.getByRole('button', { name: 'Help' }).click();
    const panel = await page.getByRole('dialog').boundingBox();
    expect(panel.y).toBeGreaterThanOrEqual(0);
    expect(panel.y + panel.height).toBeLessThanOrEqual(height);
    // The last instruction can be reached.
    const last = page.getByRole('dialog').getByRole('listitem').last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport();
  });
}

test('the marbles wait while the help is open', async ({ page }) => {
  await page.goto('/marble-rain/');
  await page.getByRole('button', { name: 'Help' }).click();
  const look = () => page.locator('main canvas:not([aria-hidden])').evaluate((c) => c.toDataURL());
  const before = await look();
  await page.waitForTimeout(600);
  expect(await look()).toBe(before);
});
