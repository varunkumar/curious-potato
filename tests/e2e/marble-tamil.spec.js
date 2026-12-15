import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { units, VOWELS } from '../../marble-rain/tamil.js';
import { parseWords } from '../../marble-rain/words.js';

const list = parseWords(readFileSync(new URL('../../marble-rain/words-ta.txt', import.meta.url), 'utf8'));

test('Tamil letters make Tamil words with uyirmei forms', async ({ page }) => {
  test.slow();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/marble-rain/');
  await page.waitForLoadState('load');
  const language = page.getByRole('button', { name: 'Tamil words' });
  await language.click();
  await expect(language).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Clear' }).click();
  const play = page.getByRole('button', { name: 'Make words' });
  await expect(play).toBeEnabled({ timeout: 45_000 });
  await play.click();

  const panel = page.getByRole('dialog', { name: 'Make words' });
  const letters = new Set(await panel.locator('.keys button').allInnerTexts());
  const word = list.find((w) => units(w).length === 2 && units(w).every((u) => letters.has(u[0])));
  for (const letter of units(word)) {
    await panel.locator('.keys').getByRole('button', { name: letter[0], exact: true }).click();
    if (!VOWELS.includes(letter)) {
      await panel.getByRole('group', { name: 'Letter forms' }).getByRole('button', { name: letter, exact: true }).click();
    }
  }
  await expect(panel.getByRole('status', { name: 'Word' })).toHaveText(word);
  await panel.getByRole('button', { name: 'Submit word' }).click();
  await expect(panel.getByRole('listitem')).toContainText(word);
  await expect(panel.getByRole('status', { name: 'Stars' })).toHaveText(/★ [1-5]/);

  // The choice stays after a reload.
  await page.reload();
  await expect(language).toHaveAttribute('aria-pressed', 'true');
  await language.click();
  await expect(language).toHaveAttribute('aria-pressed', 'false');
  expect(errors).toEqual([]);
});

test('many letters and many words scroll, and the buttons stay on screen', async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 320, height: 568 });
  await page.clock.install();
  await page.goto('/marble-rain/');
  await page.getByRole('button', { name: 'Tamil words' }).click();
  await page.getByRole('button', { name: 'Clear' }).click();
  const play = page.getByRole('button', { name: 'Make words' });
  for (let i = 0; i < 30 || !(await play.isEnabled()); i++) await page.clock.runFor(1000);
  await play.click();
  const panel = page.getByRole('dialog', { name: 'Make words' });
  const letters = new Set(await panel.locator('.keys button').allInnerTexts());
  const words = list.filter((w) => units(w).every((u) => letters.has(u[0]))).slice(0, 10);
  for (const word of words) {
    // Playwright has no Tamil keys, so the test sends the key events.
    await panel.evaluate((element, keys) => {
      for (const key of keys) element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    }, [...word, 'Enter']);
  }
  await expect(panel.getByRole('listitem')).toHaveCount(words.length);
  const found = panel.getByRole('list', { name: 'Words' });
  await expect(found).toHaveClass(/more-down/);
  expect((await found.boundingBox()).height).toBeGreaterThanOrEqual(80);
  await expect(panel.getByRole('button', { name: 'Submit word' })).toBeInViewport({ ratio: 1 });
  await found.evaluate((element) => element.scrollTo(0, element.scrollHeight));
  await expect(found).toHaveClass(/more-up/);
  await expect(found).not.toHaveClass(/more-down/);
});
