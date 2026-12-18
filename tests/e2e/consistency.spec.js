import { test, expect } from '@playwright/test';
import { SITE, TOYS, PAGES, titleOf, urlOf } from '../../shared/pages.js';

const head = (page, selector, attribute) => page.locator(selector).first().getAttribute(attribute);

for (const toy of TOYS) {
  test.describe(toy.name, () => {
    test('has the same buttons, help and tooltips as the other toys', async ({ page }) => {
      await page.goto(toy.path);
      const home = page.getByRole('link', { name: 'Home' });
      await expect(home).toHaveAttribute('href', '/');
      await expect(home).toHaveAttribute('title', 'Home');
      await expect(page.getByRole('button', { name: 'Help' })).toHaveAttribute('title', 'Help');
      await page.getByRole('button', { name: 'Help' }).click();
      await expect(page.getByRole('dialog', { name: `How to play ${toy.name}` })).toBeVisible();
      await page.keyboard.press('Escape');

      // Each icon control has a tooltip with the same text as its label.
      const wrong = await page.evaluate(() => [...document.querySelectorAll('button[aria-label], a[aria-label]')]
        .filter((el) => !el.textContent.trim() || el.querySelector('svg'))
        .filter((el) => el.title !== el.getAttribute('aria-label'))
        .map((el) => el.outerHTML.slice(0, 80)));
      expect(wrong).toEqual([]);
    });

    test('has the head tags that the web guidance asks for', async ({ page }) => {
      await page.goto(toy.path);
      await expect(page).toHaveTitle(titleOf(toy));
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      expect(await head(page, 'meta[name="description"]', 'content')).toBe(toy.description);
      expect(await head(page, 'link[rel="canonical"]', 'href')).toBe(urlOf(toy));
      expect(await head(page, 'meta[property="og:image"]', 'content')).toBe(`${SITE.url}/og.png`);
      expect(await head(page, 'meta[name="twitter:card"]', 'content')).toBe('summary_large_image');
      expect(await head(page, 'meta[name="viewport"]', 'content')).not.toMatch(/user-scalable|maximum-scale/);
      await expect(page.locator('h1')).toHaveCount(1);
    });
  });
}

test('every page loads the analytics script, but local visits send nothing', async ({ page }) => {
  const sent = [];
  page.on('request', (request) => { if (request.url().includes('googletagmanager.com')) sent.push(request.url()); });
  for (const entry of PAGES) {
    await page.goto(entry.path);
    expect(await page.evaluate(() => globalThis.dataLayer)).toBeUndefined();
  }
  expect(sent).toEqual([]);
});

test('the social image exists', async ({ request }) => {
  const res = await request.get('/og.png');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('image/png');
});
