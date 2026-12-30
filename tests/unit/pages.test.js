import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { bodyTags, headTags } from '../../scripts/vite-head.js';
import { GROUPS, HOME, pageAt, PAGES, titleOf, TOYS, urlOf } from '../../shared/pages.js';

const file = (page) => `${page.path === '/' ? '' : page.path.slice(1)}index.html`;

test('every toy has a group, a tagline and a unique description', () => {
  const ids = GROUPS.map((group) => group.id);
  for (const toy of TOYS) {
    expect(ids).toContain(toy.group);
    expect(toy.tagline.length).toBeGreaterThan(10);
  }
  const descriptions = PAGES.map((page) => page.description);
  expect(new Set(descriptions).size).toBe(descriptions.length);
  for (const text of descriptions) {
    expect(text.length).toBeGreaterThanOrEqual(40);
    expect(text.length).toBeLessThanOrEqual(160);
    expect(text).not.toMatch(/["<>&]/);
  }
});

test('each group has at least one toy', () => {
  for (const group of GROUPS) expect(TOYS.some((toy) => toy.group === group.id)).toBe(true);
});

test('the title in each HTML file matches the page list', () => {
  for (const page of PAGES) {
    const html = readFileSync(file(page), 'utf8');
    expect(html).toContain(`<title>${titleOf(page)}</title>`);
    expect(html).toContain('viewport-fit=cover');
    expect(html).toContain('<html lang="en">');
  }
});

test('the vite config has an entry for each page', () => {
  const config = readFileSync('vite.config.js', 'utf8');
  for (const toy of TOYS) expect(config).toContain(`${toy.path.slice(1)}index.html`);
});

test('the sitemap lists the pages of the list, and only these', () => {
  const xml = readFileSync('public/sitemap.xml', 'utf8');
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  expect(urls).toEqual(PAGES.map(urlOf));
});

test('robots.txt allows crawling and names the sitemap', () => {
  const text = readFileSync('public/robots.txt', 'utf8');
  expect(text).toMatch(/^User-agent: \*$/m);
  expect(text).toMatch(/^Allow: \/$/m);
  expect(text).toContain(`Sitemap: ${urlOf(HOME)}sitemap.xml`);
});

test('the 404 page is not indexed', () => {
  expect(readFileSync('public/404.html', 'utf8')).toContain('<meta name="robots" content="noindex">');
});

test('head tags have a canonical link, social tags and analytics', () => {
  const tags = headTags(PAGES[1]);
  const find = (match) => tags.find((t) => Object.entries(match).every(([k, v]) => t.attrs?.[k] === v));
  expect(find({ rel: 'canonical' }).attrs.href).toBe(urlOf(PAGES[1]));
  expect(find({ property: 'og:title' }).attrs.content).toBe(titleOf(PAGES[1]));
  expect(find({ name: 'twitter:card' }).attrs.content).toBe('summary_large_image');
  expect(find({ src: '/shared/analytics.js' })).toBeTruthy();
});

test('a page with no h1 gets a hidden one', () => {
  expect(bodyTags(PAGES[1], '<body></body>').some((t) => t.tag === 'h1')).toBe(true);
  expect(bodyTags(PAGES[1], '<h1>Name</h1>').some((t) => t.tag === 'h1')).toBe(false);
});

test('a path finds its page, with or without index.html', () => {
  expect(pageAt('/rungs/')).toBe(pageAt('/rungs/index.html'));
  expect(pageAt('/')).toBe(HOME);
  expect(pageAt('/nope/')).toBeUndefined();
});

test('the home page links each toy in its group, with its tagline', () => {
  const html = readFileSync('index.html', 'utf8');
  for (const group of GROUPS) {
    const section = html.split('<section').find((part) => part.includes(`data-group="${group.id}"`));
    expect(section).toContain(`>${group.name}</h2>`);
    for (const toy of TOYS.filter((t) => t.group === group.id)) {
      expect(section).toMatch(new RegExp(`<a href="${toy.path}">.*<b>${toy.name}</b><span>${toy.tagline.replace('.', '\\.')}</span></a>`));
    }
  }
  expect((html.match(/<li [^>]*><a href=/g) ?? []).length).toBe(TOYS.length);
});

test('the scene builder has its own section at the top of the home page', () => {
  expect(GROUPS[0]).toMatchObject({ id: 'make', name: 'Make a scene' });
  expect(TOYS.filter((toy) => toy.group === 'make').map((toy) => toy.path)).toEqual(['/pocket-worlds/']);
});
