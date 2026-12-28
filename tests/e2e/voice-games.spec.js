import { test, expect } from '@playwright/test';

async function mockVolume(page) {
  await page.addInitScript(() => {
    window.volume = 0;
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: async () => ({
          getTracks: () => [
            {
              stop() {
                window.stopped = true;
              },
            },
          ],
          getAudioTracks: () => [{}],
        }),
      },
    });
    AudioContext.prototype.createMediaStreamSource = () => ({ connect() {} });
    AnalyserNode.prototype.getFloatTimeDomainData = (data) => data.fill(window.volume);
  });
}

test('Math Copter collects dots, retries and changes worlds', async ({ page }) => {
  await page.goto('/math-copter/');
  const goal = page.locator('#goal');
  await expect(goal).toContainText('Count');
  const count = (await goal.textContent()).split('●').length - 1;
  await page.locator('#tiles').getByText(String(count), { exact: true }).click();
  await expect(page.locator('#feedback')).toContainText('Well done');
  await page.locator('#retry').click();
  await expect(page.locator('#readout')).toContainText('0 / 1');
  await page.locator('#world').selectOption('2');
  await expect(page.locator('meter')).toHaveAttribute('aria-label', 'Fuel');
  await page.locator('#pause').click();
  await expect(page.locator('#scene')).toHaveAttribute('inert', '');
  await page.locator('#pause').click();
  await page.locator('#another').click();
  await expect(page.locator('#scene')).not.toHaveAttribute('inert', '');
});

test('Pip reaches the flag and plays another course', async ({ page }) => {
  await page.goto('/pip-hops/');
  const tiles = page.locator('#tiles span');
  await expect(tiles.first()).toBeVisible();
  const count = await tiles.count();
  for (let i = 0; i < count; i++) await page.getByRole('button', { name: 'Wake', exact: true }).click();
  await expect(page.locator('#feedback')).toContainText('crossed');
  await page.locator('#another').click();
  await expect(tiles).not.toHaveCount(count);
  await page.locator('#world').selectOption('1');
  await page.locator('#actions button').first().click();
  await expect(page.locator('#feedback')).toHaveText('Your turn');
});

test('calibrated microphone holds, climbs, descends and stops on pause', async ({ page }) => {
  await mockVolume(page);
  await page.goto('/math-copter/');
  await page.locator('#skill').selectOption('3');
  await page.locator('#mic').click();
  await page.getByRole('button', { name: 'Use microphone' }).click();
  const level = page.locator('#level');
  await expect(level).toContainText('Hum steadily');
  await page.evaluate(() => (window.volume = 0.1));
  await expect(level).toContainText('Mic on · Hum', { timeout: 9000 });
  const altitude = () => page.locator('#player').evaluate((el) => parseFloat(el.style.top));
  await page.waitForTimeout(1100);
  expect(await altitude()).toBe(50);
  await expect(page.locator('#feedback')).toBeEmpty();
  await expect(page.locator('#readout')).toContainText('0 /');
  await page.evaluate(() => (window.volume = 0.35));
  await expect.poll(altitude).toBe(10);
  await expect(page.locator('#tiles button').first()).toHaveClass(/aim/);
  await page.evaluate(() => (window.volume = 0.1));
  await expect(level).toContainText('Hover');
  await page.waitForTimeout(1200);
  expect(await altitude()).toBe(10);
  expect(
    (await page.locator('#tiles button').first().isDisabled()) ||
      !!(await page.locator('#feedback').textContent()),
  ).toBe(true);
  await page.evaluate(() => (window.volume = 0));
  await expect.poll(altitude).toBeGreaterThan(60);
  await page.locator('#pause').click();
  expect(await page.evaluate(() => window.stopped)).toBe(true);
});

test('every skill opens with a reachable control and no page errors', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const [slug, worlds, skills] of [
    ['math-copter', 4, 10],
    ['pip-hops', 3, 5],
  ]) {
    await page.goto('/' + slug + '/');
    for (let w = 0; w < worlds; w++) {
      await page.locator('#world').selectOption(String(w));
      for (let k = 0; k < skills; k++) {
        await page.locator('#skill').selectOption(String(k));
        await expect(page.locator('#actions button').first()).toBeVisible();
        await expect(page.locator('#goal')).not.toBeEmpty();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      }
    }
  }
  expect(errors).toEqual([]);
});

test('Math Copter uses one column, clear targets and world instruments', async ({ page }) => {
  await page.goto('/math-copter/');
  await page.locator('#world').selectOption('1');
  await expect(page.locator('#goal')).toContainText('Choose two numbers that add up to');
  await page.locator('#world').selectOption('2');
  await expect(page.locator('#tank i')).toHaveCount(2);
  await expect(page.locator('#fuel')).toContainText('Need');
  await page.locator('#world').selectOption('3');
  await page.locator('#skill').selectOption('9');
  await expect(page.locator('#propeller')).toBeAttached();
  await expect(page.locator('#player svg').last()).toBeVisible();
  for (let i = 0; i < 6; i++) await page.getByRole('button', { name: 'Fly up' }).click();
  for (let i = 0; i < 6; i++) {
    await expect(page.locator('#tiles button').nth(i)).toHaveClass(/aim/);
    await page.getByRole('button', { name: 'Fly down' }).click();
  }
  const rows = await page
    .locator('#tiles button')
    .evaluateAll((list) => list.map((b) => b.getBoundingClientRect().y));
  expect(rows).toHaveLength(6);
  expect(rows.every((v, i) => !i || v - rows[i - 1] >= 44)).toBe(true);
  await expect(page.getByRole('button', { name: 'Switch' })).toHaveCount(0);
});

test('the world and skill menus return the arrows to flight', async ({ page }) => {
  await page.goto('/math-copter/');
  await page.locator('#world').selectOption('3');
  const scene = page.locator('#scene');
  await expect(scene).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('#world')).toHaveValue('3');
  await expect(page.locator('#player')).not.toHaveClass(/underwater/);
  await expect(scene).toHaveCSS('outline-style', 'none');
  await page.locator('#skill').selectOption('9');
  await expect(scene).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#skill')).toHaveValue('9');
  await expect(page.locator('#player')).toHaveClass(/underwater/);
  await expect(page.locator('#tail-rotor')).toBeAttached();
});

test('both fraction fills require explicit choices and preserve progress', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/math-copter/');
  await page.locator('#world').selectOption('2');
  await page.locator('#skill').selectOption('9');
  const next = page.locator('#next');
  const cells = page.locator('#tank .full');
  const start = await cells.count();
  const choose = async (name) =>
    page.locator('#tiles').getByRole('button', { name, exact: true, disabled: false }).first().click();
  await expect(next).toBeDisabled();
  if (!start) await choose('1/2');
  await choose('1/4');
  await expect(cells).toHaveCount(9);
  await choose('1/3');
  await expect(cells).toHaveCount(9);
  await choose('1/4');
  await expect(cells).toHaveCount(12);
  await expect(next).toBeDisabled();
  await page.getByRole('button', { name: 'Start second fill' }).click();
  await expect(cells).toHaveCount(start);
  if (!start) await choose('1/2');
  await choose('1/3');
  await choose('1/6');
  await expect(next).toBeEnabled();
  await page.keyboard.press('Enter');
  await expect(page.locator('#skill')).toHaveValue('9');
  await expect(cells).toHaveCount(12);
});

test('scenery follows motion settings and pause', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/math-copter/');
  const layer = page.locator('#art .scenery').first();
  await expect(layer).toHaveCSS('animation-name', 'travel');
  await page.locator('#pause').click();
  await expect(layer).toHaveCSS('animation-play-state', 'paused');
  await page.locator('#pause').click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(layer).toHaveCSS('animation-name', 'none');
});

test('both craft have the same width and splash at the surface', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/math-copter/');
  await page.locator('#world').selectOption('3');
  const craft = page.locator('#player');
  const widths = await craft
    .locator('svg')
    .evaluateAll((list) => list.map((svg) => getComputedStyle(svg).width));
  expect(widths[0]).toEqual(widths[1]);
  await expect(page.locator('.splash')).toHaveCount(0);
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('.splash b').first()).toBeAttached();
  await expect(craft).not.toHaveClass(/underwater/);
  await expect(page.locator('.splash')).toHaveCount(0);
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.splash b').first()).toBeAttached();
  await expect(craft).toHaveClass(/underwater/);
  await expect(page.locator('.splash')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('.splash')).toHaveCount(0);
});

for (const slug of ['math-copter', 'pip-hops']) {
  test(slug + ' animates Spud and respects reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/' + slug + '/');
    const canvas = page.locator('h1 canvas');
    const frame = () => canvas.evaluate((el) => el.toDataURL());
    const before = await frame();
    await canvas.click();
    await expect.poll(async () => (await frame()) !== before).toBe(true);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(150);
    const still = await frame();
    await page.waitForTimeout(250);
    expect((await frame()) === still).toBe(true);
    await expect(page.locator('#mic')).toHaveAttribute('title', 'Voice');
  });
}

test('Pip shows the remaining steps and waits for each correct move', async ({ page }) => {
  await page.goto('/pip-hops/');
  await page.selectOption('#skill', '1');
  await expect(page.locator('#scene')).toBeFocused();
  await expect(page.locator('#instruction')).toContainText('Walk');
  await page.keyboard.press('s');
  await expect(page.locator('#readout')).toContainText('Step 1');
  await page.keyboard.press('w');
  await expect(page.locator('#instruction')).toContainText('Stop');
  const before = await page.locator('#track').getAttribute('transform');
  await page.keyboard.press('s');
  expect(await page.locator('#track').getAttribute('transform')).toBe(before);
  await expect(page.locator('#next')).toBeDisabled();
  await page.selectOption('#world', '2');
  await expect(page.locator('#instruction')).toContainText('Arrow → Walk');
  await page.keyboard.press('w');
  await expect(page.locator('#instruction')).toContainText('Hand → Stop');
  await page.getByRole('button', { name: 'Show me' }).click();
  await expect(page.locator('#readout')).toContainText('Watch Pip');
  await page.locator('#pause').click();
  await page.locator('#pause').click();
  await expect(page.locator('#readout')).toContainText('Step 2');
});

test('practice mode lets a child copy the river at their own pace', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/pip-hops/');
  await page.selectOption('#world', '1');
  await page.getByRole('button', { name: 'Practice', exact: true }).click();
  const tap = page.getByRole('button', { name: 'Tap', exact: true });
  await tap.click();
  await page.waitForTimeout(1300);
  await tap.click();
  await expect(page.locator('#next')).toBeEnabled();
  await page.locator('#next').click();
  await expect(page.locator('#skill')).toHaveValue('1');
});

test('Pip waits for a new sound after calibration and teaches each voice action', async ({ page }) => {
  await mockVolume(page);
  await page.goto('/pip-hops/');
  await page.selectOption('#skill', '1');
  await page.locator('#mic').click();
  await page.getByRole('button', { name: 'Use microphone' }).click();
  await expect(page.locator('#level')).toContainText('Hum steadily');
  await page.evaluate(() => (window.volume = 0.1));
  await expect(page.locator('#level')).toContainText('Mic on');
  await page.waitForTimeout(650);
  await expect(page.locator('#readout')).toContainText('Step 1');
  await page.evaluate(() => (window.volume = 0));
  await expect(page.locator('#instruction')).toContainText('Hum softly');
  await page.evaluate(() => (window.volume = 0.1));
  await expect(page.locator('#instruction')).toContainText('Stay quiet');
  await page.evaluate(() => (window.volume = 0));
  await expect(page.locator('#readout')).toContainText('Step 3');
  await page.locator('#pause').click();
  expect(await page.evaluate(() => window.stopped)).toBe(true);
});

for (const slug of ['math-copter', 'pip-hops']) {
  test(slug + ' keeps the calibrated microphone between rounds until switched off', async ({ page }) => {
    await mockVolume(page);
    await page.goto('/' + slug + '/');
    const mic = page.locator('#mic');
    const status = page.locator('#level');
    await mic.click();
    await page.getByRole('button', { name: 'Use microphone' }).click();
    await expect(status).toContainText('Hum steadily');
    await page.evaluate(() => (window.volume = 0.1));
    await expect(status).toContainText('Mic on', { timeout: 9000 });
    if (slug === 'math-copter') {
      const n = (await page.locator('#goal').textContent()).split('●').length - 1;
      await page.locator('#tiles').getByText(String(n), { exact: true }).click();
    } else {
      const n = await page.locator('#tiles span').count();
      for (let i = 0; i < n; i++) await page.getByRole('button', { name: 'Wake', exact: true }).click();
    }
    await expect(status).toContainText('Ready for the next round');
    await expect(mic).toBeEnabled();
    for (const id of ['next', 'retry', 'another']) {
      await page.locator('#' + id).click();
      await expect(mic).toHaveAttribute('aria-pressed', 'true');
    }
    await page.selectOption('#world', '1');
    await page.evaluate(() => (window.volume = 0));
    await expect(status).toContainText(slug === 'math-copter' ? 'Descend' : 'Quiet', { timeout: 1500 });
    expect(await page.evaluate(() => !!window.stopped)).toBe(false);
    await mic.click();
    expect(await page.evaluate(() => window.stopped)).toBe(true);
    await expect(mic).toHaveAttribute('aria-pressed', 'false');
  });
}

test('a late soft hum can start play without opening the microphone again', async ({ page }) => {
  await mockVolume(page);
  await page.goto('/pip-hops/');
  await page.locator('#mic').click();
  await page.getByRole('button', { name: 'Use microphone' }).click();
  await expect(page.locator('#level')).toContainText('No signal', { timeout: 9000 });
  await expect(page.locator('#mic')).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => (window.volume = 0.00015));
  await expect(page.locator('#level')).toContainText('Mic on · Hum');
  expect(await page.locator('#level meter').evaluate((el) => el.value)).toBeGreaterThan(0);
  expect(await page.evaluate(() => !!window.stopped)).toBe(false);
  await page.locator('#mic').click();
  expect(await page.evaluate(() => window.stopped)).toBe(true);
});
