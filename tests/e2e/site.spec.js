import { test, expect } from '@playwright/test';

test('robots.txt is plain text and names the sitemap', async ({ request }) => {
  const res = await request.get('/robots.txt');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('text/plain');
  const body = await res.text();
  expect(body).toContain('User-agent: *');
  expect(body).toContain('Allow: /');
  expect(body).toContain('Sitemap: https://curious-potato.varunkumar.dev/sitemap.xml');
});

test('sitemap.xml is XML and every URL returns 200 with no redirect', async ({ request }) => {
  const res = await request.get('/sitemap.xml');
  expect(res.headers()['content-type']).toContain('xml');
  const urls = [...(await res.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]));
  expect(urls.map((u) => u.pathname)).toEqual(['/', '/jelly-choir/', '/marble-rain/', '/key-garden/', '/song-bloom/', '/paper-pond/', '/yarn-planet/', '/lantern-breath/', '/gear-garden/', '/stillwing/', '/rungs/']);
  for (const u of urls) {
    expect((await request.get(u.pathname, { maxRedirects: 0 })).status()).toBe(200);
  }
});

test('an unknown path returns 404', async ({ request }) => {
  expect((await request.get('/nope/')).status()).toBe(404);
});

for (const [name, path] of [['Song Bloom', /\/song-bloom\/$/], ['Key Garden', /\/key-garden\/$/], ['Jelly Choir', /\/jelly-choir\/$/], ['Marble Rain', /\/marble-rain\/$/], ['Paper Pond', /\/paper-pond\/$/], ['Yarn Planet', /\/yarn-planet\/$/], ['Lantern Breath', /\/lantern-breath\/$/], ['Gear Garden', /\/gear-garden\/$/], ['StillWing', /\/stillwing\/$/], ['Rungs', /\/rungs\/$/]]) {
  test(`home links to ${name}`, async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name }).click();
    await expect(page).toHaveURL(path);
  });
}
