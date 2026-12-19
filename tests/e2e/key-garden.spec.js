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
  if (isMobile) {
    await page.click('#lower');
    await expect(page.locator('#keys button').first()).toHaveAccessibleName('C3');
  } else {
    await expect(page.locator('#keys button')).toHaveCount(61);
    await expect(page.locator('#lower')).toBeHidden();
    await expect(page.locator('#keys button').first()).toHaveAccessibleName('C2');
    await expect(page.locator('#keys button').last()).toHaveAccessibleName('C7');
  }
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
  await page.evaluate(() => {
    window.send(0x99, 38, 100);
    window.send(0x98, 42, 100);
    window.send(0x9b, 40, 100);
  });
  await expect(page.locator('output')).toHaveText('C7 E2');
  await page.evaluate(() => window.unplug());
  await expect(page.locator('output')).toBeEmpty();
});

test('?midimon shows the raw MIDI messages and skips the clock', async ({ page }) => {
  await page.goto('/key-garden/?midimon');
  await page.evaluate(() => {
    const port = { id: 'usb', name: 'PSR-I610', state: 'connected', type: 'input' };
    const access = { inputs: new Map([[port.id, port]]) };
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: async () => access });
    window.send = (...data) => port.onmidimessage({ data });
  });
  await page.click('#midi');
  await page.evaluate(() => { window.send(0xF8); window.send(0x9a, 40, 90); window.send(0xFE); });
  await expect(page.locator('footer')).toHaveText('9a 28 5a');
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
  const rect = await page.locator('#keys [data-note="60"]').boundingBox();
  const y = rect.y + rect.height * .82;
  await page.mouse.move(rect.x + rect.width * .5, y);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width * 1.5, y);
  await page.mouse.up();
  await expect(page.locator('output')).toHaveText('C4 D4');
  await page.click('#hold');
  await expect(page.locator('output')).toBeEmpty();
});

test('shortcuts cover the extremes and tooltips identify controls', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 1024, height: 820 });
  await page.keyboard.down('1');
  await expect(page.locator('output')).toHaveText('C2');
  await page.keyboard.up('1');
  await page.keyboard.down('Shift');
  await page.keyboard.down('k');
  await expect(page.locator('output')).toHaveText('C7');
  await page.keyboard.up('k');
  await page.keyboard.up('Shift');
  await expect(page.locator('#keys [aria-keyshortcuts]')).toHaveCount(61);
  await page.locator('#reset').hover();
  await expect(page.getByRole('tooltip')).toContainText('Reset view');
  await page.locator('#erase').hover();
  await expect(page.getByRole('tooltip')).toContainText('Clear loop');
  await page.locator('#keys button').last().focus();
  await expect(page.getByRole('tooltip')).toContainText('Shift+K');
});

test('a sound change previews the voice and changes a held note', async ({ page }) => {
  await page.evaluate(() => {
    window.tones = [];
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      window.tones.push([this.type, Math.round(this.frequency.value)]);
      return start.apply(this, args);
    };
  });
  await page.selectOption('select', 'Reed');
  await expect.poll(() => page.evaluate(() => window.tones[0])).toEqual(['sawtooth', 262]);
  await page.keyboard.down('a');
  await page.evaluate(() => { window.tones = []; });
  await page.selectOption('select', 'Organ');
  await expect.poll(() => page.evaluate(() => window.tones[0])).toEqual(['sine', 131]);
  await expect(page.locator('.screen')).toHaveText('03 Organ');
  await page.keyboard.up('a');
});

test('a recorded loop uses the new instrument on the next pass', async ({ page }) => {
  await page.click('#record');
  await page.keyboard.press('d');
  await page.click('#record');
  await page.selectOption('select', 'Reed');
  await page.evaluate(() => {
    window.repeatTones = [];
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      if (this.type === 'sawtooth') window.repeatTones.push(Math.round(this.frequency.value));
      return start.apply(this, args);
    };
  });
  await expect.poll(() => page.evaluate(() => window.repeatTones)).toContain(330);
});

test('clicking a shortcut label plays the key under it', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await page.addStyleTag({ content: '.key kbd { display: block }' });
  await page.click('#hold');
  await page.locator('#keys [data-note="60"] kbd').click();
  await expect(page.locator('output')).toHaveText('C4');
});
