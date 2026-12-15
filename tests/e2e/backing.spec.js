import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

const TUNE = [{ t: 0, note: 0, inst: 'voice' }, { t: 0.8, note: 2, inst: 'voice' }, { t: 1.6, note: 3, inst: 'voice' }];

const button = (page, name) => page.getByRole('button', { name, exact: true });
const stored = (page, key) => page.evaluate((k) => localStorage.getItem(k), key);
const starts = (page) => page.evaluate(() => window.__starts);

// The sounds that start on the live audio clock: oscillators and noise bursts.
async function open(page, tune = TUNE) {
  await page.addInitScript((seed) => {
    window.__starts = 0;
    for (const kind of [OscillatorNode, AudioBufferSourceNode]) {
      const start = kind.prototype.start;
      kind.prototype.start = function (...args) {
        if (this.context instanceof AudioContext) window.__starts++;
        return start.apply(this, args);
      };
    }
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('cp-song', JSON.stringify(seed));
      sessionStorage.setItem('seeded', '1');
    }
  }, tune);
  await page.goto('/jelly-choir/');
}

async function playThrough(page) {
  await page.evaluate(() => { window.__starts = 0; });
  await button(page, 'Play').click();
  await expect(button(page, 'Stop')).toBeVisible();
  await expect(button(page, 'Play')).toBeVisible({ timeout: 6000 });
  return starts(page);
}

test('chords and beat start on, and the browser keeps the switches', async ({ page }) => {
  await open(page);
  for (const name of ['Chords', 'Beat']) await expect(button(page, name)).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Beat').click();
  await expect(button(page, 'Beat')).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(button(page, 'Beat')).toHaveAttribute('aria-pressed', 'false');
  await expect(button(page, 'Chords')).toHaveAttribute('aria-pressed', 'true');
});

test('each switch adds its layer to the replay', async ({ page }) => {
  await open(page);
  const both = await playThrough(page);
  await button(page, 'Chords').click();
  const beat = await playThrough(page);
  await button(page, 'Beat').click();
  const melody = await playThrough(page);
  expect(melody).toBe(6); // the voice has one oscillator and one vibrato
  expect(beat).toBeGreaterThan(melody);
  expect(both).toBeGreaterThan(beat);
});

test('a song brings its own chords, and Clear removes them', async ({ page }) => {
  await open(page, []);
  await button(page, 'Songs and files').click();
  await button(page, 'Happy Birthday').click();
  await expect.poll(async () => JSON.parse(await stored(page, 'cp-backing'))?.style).toBe('waltz');
  await button(page, 'Clear').click();
  await button(page, 'Clear: tap again').click();
  expect(JSON.parse(await stored(page, 'cp-backing'))).toBeNull();
});

test('the WAV file has the layers that are on', async ({ page }, info) => {
  await open(page);
  const download = async (name) => {
    await button(page, 'Songs and files').click();
    const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Download audio (WAV)').click()]);
    await file.saveAs(info.outputPath(name));
    await page.keyboard.press('Escape');
    return readFile(info.outputPath(name));
  };
  const full = await download('full.wav');
  await button(page, 'Chords').click();
  await button(page, 'Beat').click();
  const bare = await download('bare.wav');
  expect(full.equals(bare)).toBe(false);
});
