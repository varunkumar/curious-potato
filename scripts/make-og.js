// Makes `public/og.png`, the picture of link previews. Run: node scripts/make-og.js
// It draws the picture with the same code as the share card.
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({ server: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`${server.resolvedUrls.local[0]}scripts/og.html`);
  await page.waitForSelector('body[data-ready]');
  const data = await page.locator('#card').evaluate((canvas) => canvas.toDataURL('image/png').split(',')[1]);
  writeFileSync(new URL('../public/og.png', import.meta.url), Buffer.from(data, 'base64'));
} finally {
  await browser.close();
  await server.close();
}
