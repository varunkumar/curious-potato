import { readFile, writeFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { composeLayout, xOf } from '../../jelly-choir/staff.js';

const TUNE = [{ t: 0, note: 0, inst: 'bell' }, { t: 2, note: 2, inst: 'piano' }, { t: 4, note: 4, inst: 'sitar' }];

const button = (page, name) => page.getByRole('button', { name, exact: true });
const slider = (page) => page.getByRole('slider', { name: 'Seek' });
const time = (page) => page.locator('.time');
const song = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('cp-song') ?? '[]'));
const starts = (page) => page.evaluate(() => window.__starts);

async function open(page, tune) {
  await page.addInitScript((seed) => {
    // These tests count the sounds of the melody, so the layers are off.
    localStorage.setItem('cp-chords', '0');
    localStorage.setItem('cp-beat', '0');
    window.__starts = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      if (this.context instanceof AudioContext) window.__starts++;
      return start.apply(this, args);
    };
    if (seed && !sessionStorage.getItem('seeded')) {
      localStorage.setItem('cp-song', JSON.stringify(seed));
      sessionStorage.setItem('seeded', '1');
    }
  }, tune);
  await page.goto('/jelly-choir/');
}
const panel = async (page) => button(page, 'Songs and files').click();

test('the slider shows the time and seeks to it', async ({ page }) => {
  await open(page, TUNE);
  await expect(time(page)).toHaveText('0:00 / 0:04');
  await slider(page).fill('3');
  await expect(time(page)).toHaveText('0:03 / 0:04');
  await expect(slider(page)).toHaveAttribute('aria-valuetext', '0:03 of 0:04');
  // Only the last note is left to play: one bell-sized gap, then the sitar's three oscillators.
  await button(page, 'Play').click();
  await expect.poll(() => starts(page)).toBe(3);
  await expect(button(page, 'Play')).toBeVisible({ timeout: 4000 });
  await expect(time(page)).toHaveText('0:00 / 0:04');
  expect(await starts(page)).toBe(3);
});

test('a tap on the times seeks to that time', async ({ page, isMobile }) => {
  await open(page, TUNE);
  const { width, height } = page.viewportSize();
  const spot = { x: xOf(2.5, 0), y: composeLayout(width, height).staff.y + 12 }; // clear of the slider, or a phone moves the tap to it
  await (isMobile ? page.touchscreen.tap(spot.x, spot.y) : page.mouse.click(spot.x, spot.y));
  await expect(time(page)).toHaveText('0:02 / 0:04');
  expect(Number(await slider(page).inputValue())).toBeCloseTo(2.5, 1);
  expect(await song(page)).toEqual(TUNE);
});

test('saves the notes to a file and loads them back', async ({ page }, info) => {
  await open(page, TUNE);
  await panel(page);
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Save notes').click()]);
  expect(download.suggestedFilename()).toBe('tune.json');
  const saved = info.outputPath('tune.json');
  await download.saveAs(saved);
  expect(JSON.parse(await readFile(saved, 'utf8')).notes).toEqual(TUNE);

  await page.keyboard.press('Escape');
  await button(page, 'Clear').click();
  await button(page, 'Clear: tap again').click();
  await panel(page);
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), button(page, 'Load notes').click()]);
  await chooser.setFiles(saved);
  await expect.poll(() => song(page)).toEqual(TUNE);
  await expect(button(page, 'Load notes')).toBeHidden();
});

test('a file that is not a tune keeps the tune', async ({ page }, info) => {
  await open(page, TUNE);
  const bad = info.outputPath('bad.json');
  await writeFile(bad, '{"hello":1}');
  await panel(page);
  await button(page, 'Load notes').click();
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), button(page, 'Tap again to replace your tune').click()]);
  await chooser.setFiles(bad);
  await expect(page.getByRole('status')).toHaveText('That file is not a tune.');
  expect(await song(page)).toEqual(TUNE);
});

test('loads a built-in song, and asks before it replaces your tune', async ({ page }) => {
  await open(page, TUNE);
  await panel(page);
  await button(page, 'Hot Cross Buns').click();
  expect(await song(page)).toEqual(TUNE);
  await button(page, 'Tap again to replace your tune').click();
  await expect.poll(async () => (await song(page)).length).toBe(17);
  // A song that you did not change needs no second tap.
  await panel(page);
  await button(page, 'Mary Had a Little Lamb').click();
  await expect.poll(async () => (await song(page)).length).toBe(26);
});

test('downloads the tune as a WAV file with sound in it', async ({ page }, info) => {
  await open(page, TUNE);
  await panel(page);
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Download audio (WAV)').click()]);
  expect(download.suggestedFilename()).toBe('tune.wav');
  const path = info.outputPath('tune.wav');
  await download.saveAs(path);
  const wav = await readFile(path);
  expect(wav.toString('ascii', 0, 4)).toBe('RIFF');
  const rate = wav.readUInt32LE(24);
  const seconds = wav.readUInt32LE(40) / 2 / rate;
  expect(seconds).toBeGreaterThan(5);
  expect(seconds).toBeLessThan(7);
  // The loudest sample near each note, and in the quiet end of the gap before the last one.
  const peak = (from, to) => {
    let top = 0;
    for (let i = Math.floor(from * rate); i < to * rate; i++) top = Math.max(top, Math.abs(wav.readInt16LE(44 + i * 2)));
    return top;
  };
  for (const at of [0, 2, 4]) expect(peak(at, at + 0.3)).toBeGreaterThan(1000);
  expect(peak(3.7, 3.95)).toBeLessThan(100);
});

test('with no notes there is nothing to save or seek', async ({ page }) => {
  await open(page);
  await expect(slider(page)).toBeDisabled();
  await panel(page);
  await expect(button(page, 'Save notes')).toBeDisabled();
  await expect(button(page, 'Download audio (WAV)')).toBeDisabled();
  await expect(button(page, 'Load notes')).toBeEnabled();
});

test('plays Happy Birthday from the list', async ({ page }) => {
  await open(page);
  await panel(page);
  await button(page, 'Happy Birthday').click();
  await expect.poll(async () => (await song(page)).length).toBe(25);
  await button(page, 'Play').click();
  await expect.poll(() => starts(page)).toBeGreaterThan(0);
});
