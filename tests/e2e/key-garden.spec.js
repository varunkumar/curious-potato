import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/key-garden/');
});

test('plays, holds, and releases keys on the screen', async ({ page, isMobile }) => {
  const note = page.locator('output');
  const key = page.getByRole('button', { name: 'C4', exact: true });
  const box = await key.boundingBox();
  await page.click('#hold');
  const pointer = isMobile ? page.touchscreen : page.mouse;
  await pointer[isMobile ? 'tap' : 'click'](box.x + box.width / 2, box.y + box.height * .8);
  await expect(note).toHaveText('C4');
  await page.keyboard.down('d');
  await expect(note).toHaveText('C4 E4');
  await page.keyboard.up('d');
  await page.click('#hold');
  await expect(note).toBeEmpty();
  await page.click('#lower');
  await expect(page.locator('#keys button').first()).toHaveAccessibleName('C3');
});

test('rotates the whole instrument and resets the view', async ({ page }) => {
  await page.click('#orbit');
  await expect(page.locator('#keys button')).toHaveCount(61);
  const box = await page.locator('#stage').boundingBox();
  await page.mouse.move(box.x + box.width * .3, box.y + box.height * .9);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .7, box.y + box.height * .15, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator('.base')).toBeVisible();
  await expect(page.locator('.deck')).toBeHidden();
  await page.click('#reset');
  await expect(page.locator('.deck')).toBeVisible();
  await expect(page.locator('#orbit')).toHaveAttribute('aria-pressed', 'false');
});

test('records a phrase, plays along, then clears the loop', async ({ page }) => {
  await page.click('#record');
  await page.keyboard.down('a');
  await page.waitForTimeout(280);
  await page.keyboard.up('a');
  await page.click('#record');
  await expect(page.locator('#repeat')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.down('d');
  await expect(page.locator('output')).toHaveText(/C4 E4|E4 C4/);
  await page.keyboard.up('d');
  await page.click('#erase');
  await expect(page.locator('output')).toBeEmpty();
  await expect(page.locator('#repeat')).toBeDisabled();
});

test('handles MIDI chords, sustain, zero velocity and disconnect', async ({ page }) => {
  await page.evaluate(() => {
    const port = { id: 'usb', name: 'PSR-I610', state: 'connected', type: 'input' };
    const access = { inputs: new Map([[port.id, port]]) };
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: async () => access });
    window.send = (...data) => port.onmidimessage({ data });
    window.unplug = () => { port.state = 'disconnected'; access.onstatechange({ port }); };
  });
  await page.click('#midi');
  await expect(page.locator('footer')).toHaveText('PSR-I610');
  await page.evaluate(() => {
    window.send(144, 36, 90);
    window.send(144, 96, 110);
    window.send(176, 64, 127);
    window.send(144, 36, 0);
  });
  await expect(page.locator('output')).toHaveText('C2 C7');
  await page.evaluate(() => window.send(176, 64, 0));
  await expect(page.locator('output')).toHaveText('C7');
  await page.evaluate(() => window.unplug());
  await expect(page.locator('output')).toBeEmpty();
});

test('shows the pitch from audio input and closes the stream', async ({ page }) => {
  await page.evaluate(() => {
    const track = { stop: () => { window.stopped = true; } };
    Object.defineProperty(navigator, 'mediaDevices', { value: {
      getUserMedia: async () => ({ getTracks: () => [track] }),
    } });
    AudioContext.prototype.createMediaStreamSource = function () { return this.createGain(); };
    AnalyserNode.prototype.getFloatTimeDomainData = function (buffer) {
      for (let i = 0; i < buffer.length; i++) buffer[i] = .2 * Math.sin(880 * Math.PI * i / this.context.sampleRate);
    };
  });
  await page.click('#mic');
  await expect(page.locator('output')).toHaveText('A4');
  await page.click('#mic');
  await expect(page.locator('output')).toBeEmpty();
  expect(await page.evaluate(() => window.stopped)).toBe(true);
});

test('a chord pad plays three notes together', async ({ page }) => {
  await page.click('#hold');
  await page.getByRole('button', { name: 'A minor' }).click();
  await expect(page.locator('output')).toHaveText('C4 E4 A4');
  await page.click('#hold');
  await expect(page.locator('output')).toBeEmpty();
});

test('a sustained slide keeps both notes until release', async ({ page }) => {
  await page.click('#hold');
  const rect = await page.locator('#keys button').first().boundingBox();
  const y = rect.y + rect.height * .82;
  await page.mouse.move(rect.x + rect.width * .5, y);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width * 1.5, y);
  await page.mouse.up();
  await expect(page.locator('output')).toHaveText('C4 D4');
  await page.click('#hold');
  await expect(page.locator('output')).toBeEmpty();
});
