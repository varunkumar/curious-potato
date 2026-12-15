import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { parseWords } from '../../marble-rain/words.js';

const list = parseWords(readFileSync(new URL('../../marble-rain/words.txt', import.meta.url), 'utf8'));

// The basket starts under the cloud, so with no lines the marbles fall into it.
async function fill(page) {
  await page.goto('/marble-rain/');
  await page.waitForLoadState('load');
  await page.getByRole('button', { name: 'Clear' }).click();
  const play = page.getByRole('button', { name: 'Make words' });
  await expect(play).toBeEnabled({ timeout: 30_000 });
  return play;
}

test('caught letters make words, which get stars', async ({ page }) => {
  test.slow();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const play = await fill(page);
  await play.click();
  const panel = page.getByRole('dialog', { name: 'Make words' });
  const letters = new Set((await panel.locator('.keys button').allInnerTexts()).map((l) => l.toLowerCase()));
  const word = list.find((w) => w.length === 3 && [...w].every((l) => letters.has(l)));
  for (const letter of word) await panel.getByRole('button', { name: letter.toUpperCase(), exact: true }).click();
  await panel.getByRole('button', { name: 'Submit word' }).click();
  await expect(panel.getByRole('listitem')).toContainText(word);
  await expect(panel.getByRole('status', { name: 'Stars' })).toHaveText(/★ [1-5]/);
  await expect(panel.getByRole('status', { name: 'Seconds left' })).not.toHaveText('120');

  await panel.getByRole('button', { name: 'End round' }).click();
  await panel.getByRole('button', { name: 'Play again' }).click();
  await expect(panel).toBeHidden();
  await expect(play).toBeDisabled(); // a finished round empties the basket
  expect(errors).toEqual([]);
});

test('closing a round keeps the letters, and the timer ends a round', async ({ page }) => {
  test.slow();
  await page.clock.install();
  await page.goto('/marble-rain/');
  await page.getByRole('button', { name: 'Clear' }).click();
  const play = page.getByRole('button', { name: 'Make words' });
  for (let i = 0; i < 40 && !(await play.isEnabled()); i++) await page.clock.runFor(1000);
  await play.click();
  const panel = page.getByRole('dialog', { name: 'Make words' });
  await panel.getByRole('button', { name: 'Close' }).click();
  await expect(play).toBeEnabled();
  await play.click();
  await page.clock.runFor(121_000);
  await expect(panel.getByRole('button', { name: 'Play again' })).toBeVisible();
  await panel.getByRole('button', { name: 'Keep going' }).click();
  await expect(panel.getByRole('button', { name: 'Submit word' })).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Keep going' })).toBeHidden();
  await panel.getByRole('button', { name: 'End round' }).click();
  await expect(panel.getByRole('button', { name: 'Play again' })).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Keep going' })).toBeHidden();
});
