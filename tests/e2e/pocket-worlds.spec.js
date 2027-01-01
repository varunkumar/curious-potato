import { test, expect } from '@playwright/test';
import { looksFor } from '../../pocket-worlds/prompt.js';
import { SCENES } from '../../pocket-worlds/scenes/list.js';
import { buildPrompt, initialState, toggleLayer } from '../../pocket-worlds/prompt.js';

test.describe.configure({ timeout: 120000 }); // the test browser draws 3D in software

async function open(page, { noGl = false, query = '' } = {}) {
  if (noGl) await page.addInitScript(() => { delete window.WebGL2RenderingContext; });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto(`/pocket-worlds/${query}`);
  return errors;
}

const group = (page, name) => page.getByRole('group', { name });
const tap = (locator) => locator.evaluate((el) => el.click()); // no wait for a slow frame
const pane = (page) => page.locator('.pane');
const row = (page, label) => pane(page).locator('.tp-lblv').filter({ has: page.getByText(label, { exact: true }) });
const folder = (page, title) => pane(page).getByRole('button', { name: title, exact: true });
// A Tweakpane list reads the chosen position.
const pick = (page, label, text) => row(page, label).locator('select').evaluate((el, want) => {
  el.selectedIndex = [...el.options].findIndex((o) => o.text === want);
  el.dispatchEvent(new Event('change'));
}, text);

test('a grid picks the scene, and one closed pane holds the controls', async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator('body')).toHaveAttribute('data-view', 'gl');
  await tap(page.getByRole('button', { name: 'Scene: Street' }));
  await expect(group(page, 'Scene').getByRole('button')).toHaveText(SCENES.map((scene) => scene.name));
  await tap(group(page, 'Scene').getByRole('button', { name: 'Safari' }));
  await expect(page.getByRole('button', { name: 'Scene: Safari' })).toBeVisible();
  await expect(folder(page, 'Style')).toBeHidden();
  await tap(folder(page, 'Controls'));
  for (const title of ['Style', 'Layers', 'Light', 'Camera', 'Motion']) await expect(folder(page, title)).toBeVisible();
  await tap(folder(page, 'Style'));
  await pick(page, 'Style', 'Toon');
  await expect(row(page, 'Style').locator('select')).toBeVisible(); // a new style keeps the pane open
  expect(errors).toEqual([]);
});

for (const scene of SCENES) {
  test(`the ${scene.name} scene works in each style with each layer`, async ({ page }) => {
    const errors = await open(page, { query: `?scene=${scene.id}` });
    await expect(page.locator('body')).toHaveAttribute('data-view', 'gl');
    await tap(folder(page, 'Controls'));
    for (const look of looksFor(scene.id)) {
      await pick(page, 'Style', look.name);
      await page.waitForTimeout(100);
      await page.evaluate(() => document.querySelectorAll('.pane input[type="checkbox"]').forEach((b) => b.click()));
      await page.waitForTimeout(150);
    }
    for (const action of await group(page, 'Actions').getByRole('button').all()) await tap(action);
    await page.waitForTimeout(400);
    expect(errors).toEqual([]);
  });
}

test('each label in the pane stays on one line', async ({ page }) => {
  await open(page);
  await tap(folder(page, 'Controls'));
  for (const title of ['Style', 'Layers', 'Light', 'Camera', 'Motion']) await tap(folder(page, title));
  await page.waitForTimeout(400);
  const broken = await page.locator('.pane .tp-lblv_l').evaluateAll((labels) => labels
    .filter((el) => el.offsetParent && (el.scrollWidth > el.clientWidth || el.getClientRects()[0].height > 40))
    .map((el) => el.textContent));
  expect(broken).toEqual([]);
});

test('a finger turns the view and Reset puts the sliders back', async ({ page, isMobile }) => {
  const errors = await open(page);
  await expect(page.locator('body')).toHaveAttribute('data-view', 'gl');
  await page.mouse.move(150, 250);
  await page.mouse.down();
  await page.mouse.move(260, 280, { steps: 4 });
  await page.mouse.up();
  if (!isMobile) await page.mouse.wheel(0, 200); // a phone pinches
  await tap(folder(page, 'Controls'));
  await tap(folder(page, 'Motion'));
  const speed = row(page, 'Speed').locator('input');
  await pick(page, 'Pace', 'Slow');
  await expect(speed).toHaveValue('0.35');
  await speed.fill('0');
  await speed.press('Enter');
  await tap(pane(page).getByRole('button', { name: 'Reset sliders' }));
  await expect(speed).toHaveValue('1.00');
  expect(errors).toEqual([]);
});

for (const refused of [false, true]) {
  test(`Copy prompt shows the recipe and takes an own scene${refused ? ' with the clipboard refused' : ''}`, async ({ page }) => {
    if (refused) await page.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined }); });
    await open(page);
    await expect(page.locator('body')).toHaveAttribute('data-view', 'gl');
    await tap(row(page, 'Rain').locator('input'));
    await page.getByRole('button', { name: 'Copy prompt' }).click();
    const result = page.getByRole('textbox', { name: 'Prompt text' });
    await expect(result).toHaveValue(buildPrompt(toggleLayer(initialState(), 'rain')));
    await page.getByLabel('Your own scene (optional)').fill('A cat sorts books.');
    await expect(result).toHaveValue(buildPrompt(toggleLayer(initialState(), 'rain'), 'A cat sorts books.'));
  });
}

test('a link names a picture', async ({ page }) => {
  await open(page, { query: '?scene=train&style=toon&on=ink&camera=side' });
  await expect(row(page, 'Style').locator('select option:checked')).toHaveText('Toon');
  await expect(row(page, 'Ink lines').locator('input')).toBeChecked();
});

test('with no WebGL2 it says so, and the prompt still works', async ({ page }) => {
  const errors = await open(page, { noGl: true });
  await expect(page.getByText('This studio needs 3D graphics')).toBeVisible();
  await page.getByRole('button', { name: 'Copy prompt' }).click();
  await expect(page.getByRole('dialog', { name: 'Your prompt' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('stays flat when Spud cannot be 3D', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, options) {
      return options?.failIfMajorPerformanceCaveat ? null : get.call(this, type, options);
    };
  });
  await open(page);
  await expect(page.locator('body')).toHaveAttribute('data-view', 'flat');
});

test('the controls do not cover the corner buttons on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await open(page);
  await tap(folder(page, 'Controls'));
  await tap(folder(page, 'Layers'));
  const covered = await page.evaluate(() => {
    const corners = [...document.querySelectorAll('body > .button')].map((el) => el.getBoundingClientRect());
    return [...document.querySelectorAll('.scene, .pane, .sheet button')].filter((el) => el.offsetParent).filter((el) => {
      const a = el.getBoundingClientRect();
      return corners.some((b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
    }).map((el) => el.textContent.trim().slice(0, 20));
  });
  expect(covered).toEqual([]);
});

test('Marina draws flat sheets for a flat style, and the 3D controls go away', async ({ page }) => {
  const errors = await open(page, { query: '?scene=marina&style=collage' });
  await expect(page.locator('body')).toHaveAttribute('data-paint', 'flat');
  await expect(page.locator('canvas[data-layer="flat"]')).toBeVisible();
  await expect(page.locator('canvas[data-layer="gl"]')).toBeHidden();
  await tap(folder(page, 'Controls'));
  await expect(folder(page, 'Light')).toBeVisible();
  await tap(folder(page, 'Camera'));
  await expect(row(page, 'View')).toHaveCount(0);
  await expect(row(page, 'Distance')).toBeVisible();
  await tap(folder(page, 'Style'));
  await pick(page, 'Style', 'Cinematic');
  await expect(page.locator('body')).toHaveAttribute('data-paint', 'gl');
  expect(errors).toEqual([]);
});
