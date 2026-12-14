# Curious Potato Step 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the base site, Spud and Jelly Choir, and serve them at https://curious-potato.varunkumar.dev.

**Architecture:** Vite builds one HTML page for each toy, so each toy gets its own bundle. Shared modules in `shared/` give sound, touch input, canvas setup, buttons and Spud. Toy logic is pure JavaScript with no DOM, so Vitest can test it. Cloudflare Workers static assets serve `dist/`.

**Tech Stack:** JavaScript (ES modules), HTML, CSS, Canvas 2D, Web Audio, Vite 8.4.3, Vitest 5.1.2, Playwright 1.66.0, Wrangler 4.173.1, Node 24.

**Spec:** `docs/superpowers/specs/2026-12-14-curious-potato-design.md`

## Global Constraints

- Plain JavaScript (ES modules), HTML and CSS. No React. No runtime dependencies.
- No accounts, backend, scores or menus in a toy.
- No text instructions in a toy. Toy pages show no visible text. Buttons are icons with `aria-label`.
- Full screen. Use `100dvh`, not `100vh`.
- Sound starts after the first tap. A mute button is always available on a toy page.
- All sound is made in code (Web Audio). No audio files.
- All art, code, sound and names are original.
- Spud: a round, warm brown potato with big eyes and one small leaf on top. It blinks, looks at the pointer and reacts to the user.
- Failure: a toy that stutters on a phone, or that needs an explanation.
- `robots.txt` follows RFC 9309 and has a `Sitemap:` line with the full URL. `sitemap.xml` lists only live pages with status 200.
- With `prefers-reduced-motion: reduce`, stop idle motion and halve wobble size. Touch reactions stay.
- Use ASD-STE100 Simplified Technical English in docs, comments and commit messages. Never use em dashes.

## Review Focus

1. Two or more fingers at once, or a `pointercancel` (a call, a system gesture): each finger owns its blob, and no blob stays stretched. (Tests in Tasks 3 and 6.)
2. First touch on iPhone, or return after screen lock: the tap that starts audio also sings, and later taps sing again. (Tests in Task 2.)
3. Rotation or a small screen (320x568, 568x320): all 7 blobs and Spud stay visible and do not overlap. (Tests in Task 5.)
4. A fast swipe that jumps over a blob between two events: the blob still sings, once. (Tests in Task 6.)
5. No Web Audio, or `localStorage` that throws (private mode): the toy still moves and shows no error. (Tests in Task 2.)

## File Structure

```
package.json  vite.config.js  wrangler.jsonc  playwright.config.js  .gitignore  README.md
index.html                   home page
jelly-choir/index.html       toy page
jelly-choir/main.js          wires canvas, sound, input, Spud
jelly-choir/blob.js          wobble physics
jelly-choir/layout.js        positions for blobs and Spud
jelly-choir/choir.js         input rules and notes
jelly-choir/draw.js          Canvas 2D drawing of blobs
shared/colors.js  shared/base.css
shared/sound.js  shared/input.js  shared/canvas.js  shared/buttons.js  shared/spud.js
home/main.js                 Spud on the home page
public/robots.txt  public/sitemap.xml  public/404.html  public/favicon.svg
tests/unit/*.test.js         Vitest
tests/e2e/*.spec.js          Playwright, against `wrangler dev`
```

---

### Task 1: Site shell

**Files:**
- Create: `package.json`, `.gitignore`, `vite.config.js`, `wrangler.jsonc`, `playwright.config.js`
- Create: `index.html`, `jelly-choir/index.html`, `shared/base.css`, `shared/colors.js`, `public/robots.txt`, `public/sitemap.xml`, `public/404.html`, `public/favicon.svg`
- Test: `tests/e2e/site.spec.js`

**Interfaces:**
- Produces: scripts `npm run dev`, `npm run build`, `npm test` (Vitest), `npm run e2e` (Playwright).
- Produces: `colors` from `shared/colors.js`: `{ bg, ink, spud, spudDark, leaf, blobs: string[7] }`. `shared/base.css` defines the same values as `--bg`, `--ink`.

**Decisions:**
- `vite.config.js`: `appType: 'mpa'`; `build.rolldownOptions.input` has `index.html` and `jelly-choir/index.html`; `test.include: ['tests/unit/**/*.test.js']`.
- `wrangler.jsonc`: `name: "curious-potato"`, `compatibility_date: "2026-12-14"`, `assets: { directory: "./dist", not_found_handling: "404-page" }`, `routes: [{ pattern: "curious-potato.varunkumar.dev", custom_domain: true }]`.
- `playwright.config.js`: `webServer.command` is `npm run build && npx wrangler dev --port 8787`. Projects: `Desktop Chrome` and `iPhone 13` (WebKit).
- The home page lists only toys that exist: one link to `/jelly-choir/`. Add more links in later steps.
- `.gitignore`: `node_modules`, `dist`, `.wrangler`, `test-results`, `playwright-report`.

- [ ] **Step 1: Install the tools**

```bash
npm init -y
npm pkg set type=module
npm pkg set private=true --json
npm i -D vite@8.4.3 vitest@5.1.2 @playwright/test@1.66.0 wrangler@4.173.1
npx playwright install chromium webkit
```

Then add the four scripts.

- [ ] **Step 2: Write the failing test**

```js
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
  expect(urls.map((u) => u.pathname)).toEqual(['/', '/jelly-choir/']);
  for (const u of urls) {
    expect((await request.get(u.pathname, { maxRedirects: 0 })).status()).toBe(200);
  }
});

test('an unknown path returns 404', async ({ request }) => {
  expect((await request.get('/nope/')).status()).toBe(404);
});

test('home links to Jelly Choir', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Jelly Choir' }).click();
  await expect(page).toHaveURL(/\/jelly-choir\/$/);
});
```

- [ ] **Step 3: Run `npm run e2e`.** Expected: FAIL (the server cannot build yet).
- [ ] **Step 4: Create the files from the decisions above.** Each HTML page has `lang="en"`, a viewport meta with `viewport-fit=cover`, a unique title and the favicon link.
- [ ] **Step 5: Run `npm run e2e`.** Expected: 8 passed (4 tests, 2 projects).
- [ ] **Step 6: Commit** `feat: add site shell with robots and sitemap`.

---

### Task 2: Sound

**Files:**
- Create: `shared/sound.js`
- Test: `tests/unit/sound.test.js`

**Interfaces:**
- Produces: `createSound({ AudioContextClass = globalThis.AudioContext, storage = globalThis.localStorage } = {})` returns:
  - `unlock(): void`: creates the context, or resumes it if its state is not `'running'`.
  - `playNote(freq: number, { duration = 0.7 } = {}): void`
  - `isMuted(): boolean`
  - `setMuted(muted: boolean): void`: saved under key `cp-muted` as `'1'` or `'0'`.

**Decisions:**
- A note sounds like a short sung vowel: soft attack, vibrato, low-pass filter.
- All voices go through one gain and one `DynamicsCompressor`. Maximum 12 live voices; drop new notes above that.
- `playNote` on a suspended context schedules the note anyway. On a phone, `pointerdown` cannot start audio; `pointerup` can. The note then plays at the resume.
- `playNote` does nothing when muted or when `unlock()` was never called.

- [ ] **Step 1: Write the failing test.** Make a `FakeAudioContext` in the test file. It starts `'suspended'`, counts `oscillator.start()` calls and counts `resume()` calls.

```js
test('the first tap schedules a note and resumes on pointer up', () => {
  const s = createSound({ AudioContextClass: Fake, storage: memoryStorage() });
  s.unlock(); s.playNote(440);
  expect(Fake.last.starts).toBeGreaterThan(0);
  s.unlock();
  expect(Fake.last.resumes).toBe(2);
});
test('resumes an interrupted context', () => { /* state = 'interrupted'; unlock(); resumes goes up by 1 */ });
test('muted plays nothing and the setting persists', () => {
  /* setMuted(true); playNote(440); starts === 0; a second createSound with the same storage: isMuted() === true */
});
test('caps live voices at 12', () => { /* 30 playNote calls; starts / oscillatorsPerVoice === 12 */ });
test('works without Web Audio', () => {
  const s = createSound({ AudioContextClass: null, storage: memoryStorage() });
  expect(() => { s.unlock(); s.playNote(440); }).not.toThrow();
});
test('works when storage throws', () => { /* getItem and setItem throw; createSound and setMuted(true) do not throw; isMuted() === true */ });
```

Write the comment-only tests as real assertions.

- [ ] **Step 2: Run `npm test`.** Expected: FAIL, `shared/sound.js` not found.
- [ ] **Step 3: Implement `createSound`.** Wrap every `storage` call in `try`.
- [ ] **Step 4: Run `npm test`.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: add shared sound`.

---

### Task 3: Input, canvas and buttons

**Files:**
- Create: `shared/input.js`, `shared/canvas.js`, `shared/buttons.js`
- Modify: `shared/base.css`
- Test: `tests/unit/input.test.js`, `tests/unit/canvas.test.js`

**Interfaces:**
- Consumes: `createSound` result (Task 2).
- Produces:
  - `attachPointers(el, { down, move, up }): () => void` (returns detach). Each handler gets `{ id, x, y, prevX, prevY }` in CSS pixels relative to `el`. `pointercancel` and `lostpointercapture` call `up`, once for each pointer.
  - `fitCanvas(canvas, onResize: (width, height) => void): void`. Sizes the backing store with `devicePixelRatio` capped at 2.
  - `startLoop(frame: (dt: number) => void): () => void`. `dt` is in seconds, clamped to `1/30`.
  - `mountButtons(sound): void`. Adds a home link (`aria-label="Home"`, `href="/"`) top left and a button (`aria-label="Mute"`, `aria-pressed`) top right.

**Decisions:**
- Call `sound.unlock()` on `pointerdown`, `pointerup` and `keydown` at `window` level, inside `mountButtons`.
- The canvas has `touch-action: none` (it is a drawing surface). The buttons are at least 48x48 px, respect `env(safe-area-inset-*)` and keep the browser focus ring.

- [ ] **Step 1: Write the failing tests.** Use an `EventTarget` as the fake element with `getBoundingClientRect` and `setPointerCapture`.

```js
test('reports each pointer with its previous position', () => {
  /* down id 1 at (10,10), down id 2 at (50,50), move id 1 to (20,10)
     -> move got { id: 1, x: 20, y: 10, prevX: 10, prevY: 10 } */
});
test('cancel ends a pointer exactly once', () => {
  /* down id 1; pointercancel id 1; lostpointercapture id 1 -> up called 1 time */
});
test('a move with no down is ignored', () => { /* move not called */ });
test('loop clamps a long frame', () => {
  /* stub requestAnimationFrame; frames at 0 ms then 5000 ms -> dt === 1/30 */
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement the three modules.** Use `ResizeObserver` in `fitCanvas`.
- [ ] **Step 4: Run `npm test`.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: add shared input, canvas and buttons`.

---

### Task 4: Spud

**Files:**
- Create: `shared/spud.js`, `home/main.js`
- Modify: `index.html`
- Test: `tests/unit/spud.test.js`

**Interfaces:**
- Consumes: `colors`, `fitCanvas`, `startLoop`, `attachPointers`.
- Produces: `createSpud({ random = Math.random, calm = false } = {})` returns:
  - `lookAt(x, y)`, `react(strength = 1)` (bounce and arm swing), `update(dt)`
  - `draw(ctx, { x, y, r })`
  - `state`: `{ eyeX, eyeY, blink, bounce }`. `eyeX` and `eyeY` are in -1..1, `blink` is 0 (open) to 1 (closed).
  - `draw` sets the eye direction from the last `lookAt` point and `{ x, y }`.

**Decisions:**
- `calm` is true for reduced motion: no idle bob. Blink and eye motion stay.
- Spud conducts with two small arms. `react` swings them.
- On the home page, Spud looks at the pointer and reacts to a tap. The home page is silent, so it has no mute button.

- [ ] **Step 1: Write the failing test**

```js
const ctx = stubContext(); // Proxy that accepts every call and property
test('eyes stay in range and follow the pointer', () => {
  const s = createSpud(); s.lookAt(10000, 0); s.draw(ctx, { x: 0, y: 0, r: 50 });
  expect(s.state.eyeX).toBeGreaterThan(0.9); expect(s.state.eyeX).toBeLessThanOrEqual(1);
});
test('blinks within 6 seconds and opens again', () => { /* step 0.016 for 6 s; saw blink > 0.9, then blink === 0 */ });
test('a reaction fades out', () => { /* react(); bounce > 0; after 2 s of update, Math.abs(bounce) < 0.01 */ });
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement `createSpud`, then add it to the home page.**
- [ ] **Step 4: Run `npm test` and `npm run e2e`.** Expected: PASS.
- [ ] **Step 5: Look at the home page** on desktop and phone sizes. Make sure that Spud matches the description in Global Constraints.
- [ ] **Step 6: Commit** `feat: add Spud`.

---

### Task 5: Blob physics and layout

**Files:**
- Create: `jelly-choir/blob.js`, `jelly-choir/layout.js`
- Test: `tests/unit/blob.test.js`, `tests/unit/layout.test.js`

**Interfaces:**
- Produces:
  - `createBlob({ x, y, r }, { calm = false } = {})` returns `{ home: {x,y}, x, y, r, offsets: Float32Array(16), speeds: Float32Array(16), vx, vy, mouth, grabbed }`.
  - `pokeBlob(blob, px, py)`: pushes the outline in on the side of `(px, py)` and opens the mouth (`mouth = 1`).
  - `dragBlob(blob, px, py)`: sets `grabbed`, moves the center to the point, at most `1.5 * r` from home. `releaseBlob(blob)` clears `grabbed`.
  - `stepBlob(blob, dt)`: advances physics. `mouth` falls to 0 in 0.5 s.
  - `layout(width, height)` returns `{ blobs: {x,y,r}[7], spud: {x,y,r} }`.

**Decisions:**
- The wobble model is a ring of 16 radial springs. Each point also pulls toward its neighbors:

```js
for (let i = 0; i < 16; i++) {
  const o = blob.offsets;
  const neighbors = (o[(i + 15) % 16] + o[(i + 1) % 16]) / 2 - o[i];
  blob.speeds[i] += (-180 * o[i] + 120 * neighbors) * dt;
  blob.speeds[i] *= Math.exp(-4 * dt);
}
for (let i = 0; i < 16; i++) blob.offsets[i] += blob.speeds[i] * dt;
```

- The center uses the same spring and damping toward `home` when not grabbed.
- Clamp `dt` to `1/30` in `stepBlob` too. Clamp each offset to `±0.5 * r`. `calm` halves the poke size.
- Layout: if `width >= height`, one row in a gentle arc. If not, rows of 2, 3 and 2. Spud is at the top center. Keep the top corners free for the 48 px buttons. Blob order is left to right, then top to bottom.

- [ ] **Step 1: Write the failing tests**

```js
test('a poke wobbles then settles within 3 s', () => {
  const b = createBlob({ x: 100, y: 100, r: 50 });
  pokeBlob(b, 150, 100);
  expect(Math.max(...b.offsets.map(Math.abs), ...b.speeds.map(Math.abs))).toBeGreaterThan(1);
  for (let i = 0; i < 180; i++) stepBlob(b, 1 / 60);
  expect(Math.max(...b.offsets.map(Math.abs))).toBeLessThan(0.5);
  expect(b.mouth).toBe(0);
});
test('a released blob goes home', () => { /* dragBlob far; distance === 1.5 * r; release; 3 s; within 1 px of home */ });
test('a long frame stays finite', () => { /* poke; stepBlob(b, 10) x 100; every offset finite and |offset| <= 25 */ });
test.each([[320, 568], [568, 320], [390, 844], [1440, 900]])('fits %i x %i', (w, h) => {
  const { blobs, spud } = layout(w, h);
  const all = [...blobs, spud];
  expect(blobs).toHaveLength(7);
  for (const c of all) {
    expect(c.x - c.r).toBeGreaterThanOrEqual(0); expect(c.x + c.r).toBeLessThanOrEqual(w);
    expect(c.y - c.r).toBeGreaterThanOrEqual(0); expect(c.y + c.r).toBeLessThanOrEqual(h);
    for (const [bx, by] of [[36, 36], [w - 36, 36]])
      expect(Math.hypot(c.x - bx, c.y - by)).toBeGreaterThan(c.r + 24);
  }
  all.forEach((a, i) => all.slice(i + 1).forEach((b) =>
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r)));
  for (const b of blobs) expect(b.r).toBeGreaterThanOrEqual(30);
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement both modules.** Tune the spring numbers for feel; keep the tests green.
- [ ] **Step 4: Run `npm test`.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: add jelly physics and layout`.

---

### Task 6: Choir rules

**Files:**
- Create: `jelly-choir/choir.js`
- Test: `tests/unit/choir.test.js`

**Interfaces:**
- Consumes: Task 5 functions; pointer objects from Task 3.
- Produces: `NOTES = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33]` and `createChoir({ width, height, onSing: (index, freq) => void, calm = false })` returns `{ blobs, spud, resize(width, height), down(p), move(p), up(p), step(dt) }`. `spud` is the `{x,y,r}` from `layout`.

**Rules:**
- `down` on a blob: poke it, sing, and grab it for this pointer. One pointer for each blob.
- `move`: drag the grabbed blob. Any other blob that the segment `prev -> current` enters is poked and sings.
- A blob sings once for each entry. It sings again only after that pointer leaves it.
- `down` on empty space, then `move`, sweeps across blobs with the same rule.
- `up`: release the grabbed blob.
- `resize`: apply the new layout and release all pointers.

- [ ] **Step 1: Write the failing tests.** Use `createChoir` at 1440x900 and read positions from `choir.blobs`.

```js
test('a tap sings that blob once', () => { /* down + up on blobs[2].home -> calls === [[2, 329.63]] */ });
test('a fast swipe across the row sings all 7 in order', () => {
  /* down left of blobs[0]; one move to each blob center in turn -> indexes 0..6, each once.
     Then a new pointer: down left of blobs[3], one move to the right of it -> index 3 sings once */
});
test('jitter inside a blob does not sing again', () => { /* down, then 20 small moves -> 1 call */ });
test('two fingers hold two blobs', () => { /* down id 1 on 0, id 2 on 1; both grabbed; up id 1 -> only 0 released */ });
test('resize during a drag leaves no blob stretched', () => {
  /* down, drag, resize(390, 844); every blob: grabbed false, x === home.x, y === home.y */
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement `createChoir`.**
- [ ] **Step 4: Run `npm test`.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: add choir rules`.

---

### Task 7: Jelly Choir page

**Files:**
- Create: `jelly-choir/main.js`, `jelly-choir/draw.js`
- Modify: `jelly-choir/index.html`
- Test: `tests/e2e/jelly-choir.spec.js`

**Interfaces:**
- Consumes: all of the above.
- Produces: `drawBlob(ctx, blob, color, time)` in `draw.js`.

**Decisions:**
- One full-screen canvas. `onSing` calls `sound.playNote(freq)` and `spud.react()`.
- Spud looks at the last pointer position.
- A blob is a smooth closed curve through its 16 points, with two eyes and a mouth. The mouth size follows `blob.mouth`.
- `calm` comes from `matchMedia('(prefers-reduced-motion: reduce)')`. Calm mode stops idle breathing of blobs.
- The canvas has `role="img"` and `aria-label="Seven jelly blobs that sing"`.

- [ ] **Step 1: Write the failing test.** Use `addInitScript` to wrap `AudioContext.prototype.createOscillator` and count `start` calls in `window.__starts`. Import `layout` from `jelly-choir/layout.js` to find blob centers.

```js
test('a tap on a blob makes sound, and mute stops it', async ({ page }) => {
  /* open /jelly-choir/; click blob 0 -> __starts > 0;
     click button "Mute"; note __starts; click blob 1 -> __starts is the same; aria-pressed="true" */
});
test('the page shows no text and has no errors', async ({ page }) => {
  /* collect pageerror and console errors; tap all 7 blobs; errors == [];
     (await page.locator('body').innerText()).trim() === '' */
});
test('loads only its own code', async ({ page }) => {
  /* collect script URLs; none contains 'home' */
});
```

If Vite puts shared code in a chunk with `home` in its name, assert on the built entry name instead.

- [ ] **Step 2: Run `npm run e2e`.** Expected: the new tests FAIL.
- [ ] **Step 3: Implement `draw.js` and `main.js`.**
- [ ] **Step 4: Run `npm test` and `npm run e2e`.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: add Jelly Choir`.

---

### Task 8: Quality check and README

**Files:**
- Create: `README.md`

- [ ] **Step 1: Record a performance trace** of `/jelly-choir/` with Chrome DevTools at 390x844, 4x CPU throttle. Drag across all blobs. Expected: no long task above 50 ms and a steady 60 fps. If not, fix it before the next step.
- [ ] **Step 2: Do a check with the eye and ear:** phone size, desktop size, rotation, reduced motion, keyboard focus on the two buttons.
- [ ] **Step 3: Write `README.md`:** what the site is, the four scripts, how to add a toy (folder, `vite.config.js` input, home link, sitemap entry), how to deploy.
- [ ] **Step 4: Commit** `docs: add README`.

---

### Task 9: Deploy

- [ ] **Step 1: Ask the user for approval** to deploy the Worker and to create the `curious-potato.varunkumar.dev` custom domain. Stop until you get it.
- [ ] **Step 2: Run `npm run build && npx wrangler deploy`.** Expected: the output names the custom domain.
- [ ] **Step 3: Verify the live host**

```bash
for p in / /jelly-choir/ /robots.txt /sitemap.xml /nope/; do
  curl -s -o /dev/null -w "$p %{http_code} %{content_type}\n" "https://curious-potato.varunkumar.dev$p"
done
curl -s https://curious-potato.varunkumar.dev/robots.txt
```

Expected: 200 for the first four, `text/plain` for robots, XML for the sitemap, 404 for `/nope/`. Cloudflare can add managed rules to `robots.txt`. Make sure that the `Sitemap:` line is there.

- [ ] **Step 4: Ask the user to test on a real phone**, including the first tap, the silent switch and a screen lock.
