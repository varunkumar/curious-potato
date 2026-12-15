import { test, expect } from '@playwright/test';
import { layout } from '../../jelly-choir/layout.js';
import { composeLayout, lineY, xOf } from '../../jelly-choir/staff.js';

const screen = (page) => {
  const { width, height } = page.viewportSize();
  const parts = composeLayout(width, height);
  return { ...parts, blobs: layout(width, parts.stage).blobs };
};
const tap = (page, isMobile, { x, y }) =>
  (isMobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
const song = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('cp-song') ?? '[]'));
const button = (page, name) => page.getByRole('button', { name, exact: true });

async function open(page) {
  await page.addInitScript(() => {
    // These tests count the sounds of the melody, so the layers are off.
    localStorage.setItem('cp-chords', '0');
    localStorage.setItem('cp-beat', '0');
    window.__starts = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      window.__starts++;
      return start.apply(this, args);
    };
  });
  await page.goto('/jelly-choir/');
}
const starts = (page) => page.evaluate(() => window.__starts);

test('records a tune with its pauses and instrument, and replays it', async ({ page, isMobile }) => {
  await open(page);
  const { blobs } = screen(page);
  await expect(button(page, 'Play')).toBeDisabled();
  await button(page, 'Sitar').click();
  await button(page, 'Record').click();
  await tap(page, isMobile, blobs[0]);
  await page.waitForTimeout(700);
  await tap(page, isMobile, blobs[2]);
  await button(page, 'Record').click();

  const tune = await song(page);
  expect(tune.map((n) => [n.note, n.inst])).toEqual([[0, 'sitar'], [2, 'sitar']]);
  expect(tune[1].t - tune[0].t).toBeGreaterThan(0.65);
  expect(tune[1].t - tune[0].t).toBeLessThan(1.2);

  const before = await starts(page);
  await button(page, 'Play').click();
  await expect(button(page, 'Stop')).toBeVisible();
  await expect(button(page, 'Play')).toBeVisible({ timeout: 4000 });
  expect(await starts(page)).toBeGreaterThan(before);
  expect(await song(page)).toEqual(tune);
});

test('a tap on the lines adds a note, more taps make it longer, then remove it', async ({ page, isMobile }) => {
  await open(page);
  const { staff } = screen(page);
  const spot = { x: xOf(1.5, 0), y: lineY(staff, 4) };
  await tap(page, isMobile, spot);
  await expect.poll(() => song(page)).toHaveLength(1);
  const [added] = await song(page);
  expect(added.note).toBe(4);
  expect(added.t).toBeCloseTo(1.5, 1);
  for (const beats of [2, 3]) {
    await tap(page, isMobile, spot);
    await expect.poll(async () => (await song(page))[0]?.beats).toBe(beats);
  }
  await tap(page, isMobile, spot);
  await expect.poll(() => song(page)).toHaveLength(0);
});

test('an instrument button shows its name on hover or focus', async ({ page, isMobile }) => {
  await open(page);
  const tip = page.locator('#tip-harmonium');
  await expect(tip).toBeHidden();
  if (isMobile) await button(page, 'Harmonium').focus();
  else await button(page, 'Harmonium').hover();
  await expect(tip).toBeVisible();
  await expect(tip).toHaveText('Harmonium');
  // The name is next to its button, above it, and on the screen.
  const [a, b] = await Promise.all([tip.boundingBox(), button(page, 'Harmonium').boundingBox()]);
  expect(a.y + a.height).toBeLessThanOrEqual(b.y + 1);
  expect(a.x).toBeGreaterThanOrEqual(0);
  expect(a.x + a.width).toBeLessThanOrEqual(page.viewportSize().width);
  await page.keyboard.press('Escape');
  await expect(tip).toBeHidden();
});

test('a drag on the lines scrolls a long tune and adds nothing', async ({ page, isMobile }) => {
  await page.addInitScript(() => localStorage.setItem('cp-song', JSON.stringify([{ t: 30, note: 1, inst: 'bell' }])));
  await open(page);
  const { staff } = screen(page);
  const y = lineY(staff, 3);
  await page.mouse.move(300, y);
  await page.mouse.down();
  await page.mouse.move(100, y, { steps: 5 });
  await page.mouse.up();
  expect(await song(page)).toHaveLength(1);
  // The drag moved the lines by 200 pixels, so a tap now lands later in the tune.
  await tap(page, isMobile, { x: xOf(1, 0), y });
  await expect.poll(() => song(page)).toHaveLength(2);
  expect((await song(page))[0].t).toBeCloseTo(1 + 200 / 70, 1);
});

test('clear needs a second tap, and the instrument stays after a reload', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('cp-song', JSON.stringify([{ t: 0, note: 1, inst: 'bell' }]));
      sessionStorage.setItem('seeded', '1');
    }
  });
  await open(page);
  await button(page, 'Clear').click();
  expect(await song(page)).toHaveLength(1);
  await button(page, 'Clear: tap again').click();
  expect(await song(page)).toHaveLength(0);
  await button(page, 'Tabla').click();
  await page.reload();
  await expect(button(page, 'Tabla')).toHaveAttribute('aria-pressed', 'true');
});

for (const [width, height] of [[320, 568], [390, 844], [568, 320], [844, 390], [900, 700], [1280, 800]]) test(`all controls fit on a ${width} x ${height} screen`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  await open(page);
  const boxes = await page.locator('.tool, .seek').evaluateAll((list) => list.map((b) => b.getBoundingClientRect().toJSON()));
  expect(boxes).toHaveLength(16);
  for (const box of boxes) expect(box.width).toBeGreaterThanOrEqual(23.9);
  const { staff, stage } = composeLayout(width, height);
  // The instruments stand apart from the other controls.
  const [picks, controls] = await page.locator('.toolbar .group').evaluateAll((list) => list.map((g) => g.getBoundingClientRect().toJSON()));
  expect(Math.max(controls.top - picks.bottom, controls.left - picks.right)).toBeGreaterThanOrEqual(14);
  for (const [i, a] of boxes.entries()) {
    expect(a.left).toBeGreaterThanOrEqual(0);
    expect(a.right).toBeLessThanOrEqual(width);
    expect(a.top).toBeGreaterThanOrEqual(stage);
    expect(a.bottom).toBeLessThanOrEqual(staff.y);
    for (const b of boxes.slice(i + 1)) {
      expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true);
    }
  }
});

test('a note on the lines shows the picture of its instrument', async ({ page }) => {
  const look = async (inst) => {
    await page.addInitScript((i) => localStorage.setItem('cp-song', JSON.stringify([{ t: 1, note: 3, inst: i }])), inst);
    await open(page);
    await page.waitForTimeout(300);
    const { staff } = screen(page);
    return page.screenshot({ clip: { x: xOf(1, 0) - 10, y: lineY(staff, 3) - 10, width: 20, height: 20 } });
  };
  const piano = await look('piano');
  const bell = await look('bell');
  expect(bell.equals(piano)).toBe(false);
});
