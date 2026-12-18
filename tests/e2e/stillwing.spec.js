import { test, expect } from '@playwright/test';

test('one bird stays still until a new flock starts', async ({ page }) => {
  await page.emulateMedia({ reducedMotion:'no-preference' });
  await page.goto('/stillwing/');
  const birds = page.locator('.bird');
  await expect(birds).toHaveCount(72);
  await page.getByLabel('Pause hops').click();
  const paused = await page.locator('#grove').evaluate(g =>
    g.getAnimations({ subtree: true }).filter(a => a.playState === 'paused').length);
  expect(paused).toBe(71);
  await page.getByLabel('Resume hops').click();
  const moving = await birds.evaluateAll(list => list.map(b => b.firstElementChild.getAnimations().length));
  expect(moving.filter(Boolean)).toHaveLength(71);
  await birds.nth(moving.indexOf(1)).press('Enter');
  await expect(page.locator('.miss')).toHaveCount(1);
  await expect(page.locator('.miss')).toHaveCount(0);
  await birds.nth(moving.indexOf(0)).click();
  await expect(page.locator('.found')).toHaveCount(1);
  await page.emulateMedia({ reducedMotion:'reduce' });
  await page.getByLabel('New flock').click();
  await expect(page.locator('.found')).toHaveCount(0);
  const count = () => page.locator('#grove').evaluate(g => g.getAnimations({ subtree:true }).length);
  expect(await count()).toBe(0);
  await page.getByLabel('Play hops').click();
  expect(await count()).toBe(71);
  await expect.poll(count).toBe(0);
});

test('the clock pauses for help and stops on a first try win', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/stillwing/');
  await page.getByLabel('Pause hops').click();
  const birds = page.locator('.bird');
  const still = await birds.evaluateAll(list => list.findIndex(b => !b.firstElementChild.getAnimations().length));
  await page.getByLabel('Resume hops').click();
  const timer = page.getByRole('timer');
  await expect(timer).toHaveText(/00:0[1-9]/);
  await page.getByLabel('Help', { exact: true }).click();
  const time = page.locator('time');
  const before = await time.textContent();
  await page.waitForTimeout(1150);
  expect(await time.textContent()).toBe(before);
  await page.getByLabel('Close').click();
  await expect(timer).not.toHaveText(before);
  await page.getByLabel('Pause hops').click();
  await expect.poll(() => page.locator('#grove').evaluate(g => g.getAnimations({ subtree: true }).length)).toBe(71);
  await page.getByLabel('Resume hops').click();
  await birds.nth(still).click();
  await expect(page.locator('#result')).toHaveText('First try!');
  const final = await time.textContent();
  await page.waitForTimeout(1150);
  expect(await time.textContent()).toBe(final);
  await page.getByLabel('New flock').click();
  await expect(timer).toHaveText('00:00');
});

test('birdsong starts on a gesture and follows mute and pause', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    window.whistles = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      window.whistles++;
      return start.apply(this, args);
    };
  });
  await page.goto('/stillwing/');
  const count = () => page.evaluate(() => window.whistles);
  expect(await count()).toBe(0);
  await page.locator('main h1').click();
  await expect.poll(count).toBeGreaterThan(0);
  const mute = page.getByLabel('Mute', { exact: true });
  await mute.click();
  const before = await count();
  await page.getByLabel('Pause hops').click();
  await mute.click();
  await page.waitForTimeout(650);
  expect(await count()).toBe(before);
  await page.getByLabel('Resume hops').click();
  await expect.poll(count).toBeGreaterThan(before);
});
