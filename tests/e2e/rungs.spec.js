import { test, expect } from '@playwright/test';

async function open(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/rungs/');
  await expect(page.locator('#ladder li')).toHaveCount(1);
  return errors;
}

const last = (page) => page.locator('#ladder li').last();
const wordOf = async (li) => (await li.locator('.letter, .tile').allTextContents()).join('');

test('shows soft and the target hard, with no sideways scroll or errors', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const errors = await open(page);
  expect(await wordOf(last(page))).toBe('soft');
  await expect(page.getByLabel('Target word: hard')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('a move adds a rung, and a tap on an earlier rung goes back', async ({ page }) => {
  await open(page);
  await last(page).locator('.letter').nth(1).click();
  await page.locator('.pick').first().click();
  await expect(page.locator('#ladder li')).toHaveCount(2);
  await page.getByRole('button', { name: 'Go back to soft' }).click();
  await expect(page.locator('#ladder li')).toHaveCount(1);
  expect(await wordOf(last(page))).toBe('soft');
});

test('hint shows a word, and a tap on it adds a rung', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Hint' }).click();
  await expect(page.locator('.ghost')).toBeVisible();
  await page.locator('.ghost').click();
  await expect(page.locator('#ladder li')).toHaveCount(2);
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.locator('#ladder li')).toHaveCount(1);
});

test('hints lead to the end, and the end shows two paths', async ({ page }) => {
  await open(page);
  for (let i = 0; i < 12 && !(await page.locator('.end').count()); i++) {
    await page.getByRole('button', { name: 'Hint' }).click();
    await page.locator('.ghost').click();
  }
  await expect(page.locator('.end')).toContainText('matches a shortest path');
  await expect(page.locator('.paths ol')).toHaveCount(2);
});

test('progress stays after a reload, and bad storage gives soft', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Hint' }).click();
  await page.locator('.ghost').click();
  await page.reload();
  await expect(page.locator('#ladder li')).toHaveCount(2);
  await page.evaluate(() => localStorage.setItem('rungs-v1', '{nope'));
  await page.reload();
  await expect(page.locator('#ladder li')).toHaveCount(1);
  expect(await wordOf(last(page))).toBe('soft');
});

test('each level and the random and daily buttons make a puzzle', async ({ page }) => {
  const errors = await open(page);
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: /^Level/ }).click();
    await expect(page.locator('#ladder li')).toHaveCount(1);
    await expect(page.locator('#target .tile').first()).toBeVisible();
  }
  await page.getByRole('button', { name: 'Random puzzle' }).click();
  await page.getByRole('button', { name: 'Daily puzzle' }).click();
  await expect(page.locator('#ladder li')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('every button has a name and a large tap target', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  for (const button of await page.locator('.tool, .letter').all()) {
    expect(await button.getAttribute('aria-label')).toBeTruthy();
    const box = await button.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
});

test('shows the name and Spud, and every icon button has a tooltip', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('heading', { name: 'Rungs' })).toBeVisible();
  await expect(page.getByRole('img', { name: /Spud/ })).toBeVisible();
  for (const button of await page.locator('.tool, .button').all()) {
    expect(await button.getAttribute('title')).toBeTruthy();
  }
});

test('a word cannot come twice', async ({ page }) => {
  await open(page);
  await last(page).locator('.letter').nth(2).click();
  await page.locator('.pick', { hasText: /^r$/ }).click(); // soft -> sort
  await last(page).locator('.letter').nth(2).click();
  const picks = await page.locator('.pick').allTextContents();
  expect(picks).not.toContain('f'); // sort -> soft is a repeat
  expect(picks.length).toBeGreaterThan(0);
});

test('the meanings panel shows the words and selects the current one', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Word meanings' }).click();
  await expect(page.locator('.meanings li')).toHaveText(['soft', 'hard']);
  expect(await page.evaluate(() => getSelection().toString())).toBe('soft');
});
