# Paper Pond Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Paper Pond toy: calm water, paper boats that ring lilies, Spud in one boat.

**Architecture:** Pure logic in `paper-pond/ripples.js` and `paper-pond/boats.js` (no DOM). A page in
`paper-pond/main.js` draws a flat Canvas 2D pond first. Then `paper-pond/scene.js` adds the Three.js view,
loaded with a dynamic `import()` so the flat pond works without Three.js.

**Tech Stack:** Plain ES modules, Vite, Vitest, Playwright, Three.js (new dependency, this page only).

**Spec:** `docs/superpowers/specs/2026-12-15-paper-pond-design.md`

## Global Constraints

- Plain JavaScript, HTML and CSS. No UI framework. All art and sound are made in code.
- Pure logic has no DOM. The toy loads only its own code and `shared/`.
- No saved scores. Buttons are icons with an `aria-label`. Instructions only in `help.js`.
- Touch and mouse both work. Reduced motion: boats and lilies stop their own motion.
- WebGL toy: fallback for no WebGL2 and for a lost context.
- Docs: ASD-STE100, no em dashes, 200 lines or less per doc.
- Pond: 3 boats, 5 lilies, at most 24 ripples at once, grid 128 by 128 (phone) or 256 by 256 (desktop).
- Run `npm test` and `npm run e2e` before you say it works. Run `graphify update .` after code changes.

## Review Focus

- A zero-length drag or a tap with no move: no NaN in the grid.
- Many fast drags in a row: the grid stays bounded (no growth without a touch).
- A long frame (hidden tab, `dt` of 5 s): the step is capped and the boats stay on the pond.
- A resize while ripples run: boats and lilies keep their relative places.
- A lost WebGL context: the flat pond takes over and the page keeps running.

## File Structure

- `paper-pond/ripples.js`: the height grid.
- `paper-pond/boats.js`: boats, lilies, notes.
- `paper-pond/flat.js`: Canvas 2D drawing of the pond.
- `paper-pond/scene.js`: Three.js drawing. The only file that imports `three`.
- `paper-pond/main.js`, `index.html`, `help.js`: the page.
- `tests/unit/pond-ripples.test.js`, `tests/unit/pond-boats.test.js`, `tests/e2e/paper-pond.spec.js`.

---

### Task 1: Ripple grid

**Files:** Create `paper-pond/ripples.js`, `tests/unit/pond-ripples.test.js`.

**Interfaces:**
- Produces: `createRipples({ size: number }) -> { size, height: Float32Array, drop(u, v, strength), wake(u0, v0, u1, v1, strength), step(dt), at(u, v): number, slope(u, v): { x, y }, energy(): number }`.
  `u` and `v` run 0 to 1. `size` is the cells on one side. Exports `MAX_DROPS = 24`.

- [ ] **Step 1: Write failing tests**
  - `a drop makes a wave that spreads`: `drop(0.5, 0.5, 1)`, step 1 s, `at(0.5, 0.5)` is not 0 and `at(0.7, 0.5)` is not 0.
  - `a wave fades`: after 20 s, `energy()` is below 1% of the value after 0.2 s.
  - `a wave stays bounded`: 200 drops over 10 s of steps, every `height` value is finite and `Math.abs(h) <= 4`.
  - `a zero-length wake is a drop`: `wake(.3,.3,.3,.3,1)` leaves no NaN.
  - `the 25th drop fades the older ripples`: `energy()` after 25 drops in 1 s is below 24 drops times one drop energy.
  - `a drop outside 0..1 is ignored`; `a long dt is capped`: `step(5)` equals about 0.1 s of motion (use fixed substeps of 1/60, at most 6).
  - `slope points downhill`: next to a raised cell, `slope().x` has the sign that points away from the peak.
- [ ] **Step 2: Run** `npx vitest run tests/unit/pond-ripples.test.js`. Expect FAIL (module missing).
- [ ] **Step 3: Implement** a damped 2D wave with two buffers (`height`, `previous`), fade 0.985 per substep, edges reflect softly.
  The 25th drop inside 3 s multiplies the grid by 0.7. `wake` calls `drop` at points 1/size apart.
- [ ] **Step 4: Run** the same command. Expect PASS.
- [ ] **Step 5: Commit** `git commit -m "feat: add the Paper Pond ripple grid"` (add the attribution line).

### Task 2: Boats and lilies

**Files:** Create `paper-pond/boats.js`, `tests/unit/pond-boats.test.js`.

**Interfaces:**
- Consumes: Task 1 `ripples.slope(u, v)`, `ripples.at(u, v)`.
- Produces: `createBoats({ width, height, ripples, calm = false, random = Math.random }) -> { boats, lilies, step(dt): Array<{ lily, boat }>, resize(width, height) }`.
  Boat: `{ x, y, angle, vx, vy, r, spud }`. Lily: `{ x, y, r, open, note }`. `open` runs 0 to 1.
  Exports `LILY_NOTES` (5 frequencies from `SCALE` in `shared/sound.js`, pentatonic: indexes 0, 1, 2, 4, 5), `BOATS = 3`, `LILIES = 5`.

- [ ] **Step 1: Write failing tests**
  - `the pond starts with 3 boats, 5 lilies and one Spud`.
  - `a ripple pushes a boat`: raise a ring near a boat, step 2 s, the boat moves away from the peak.
  - `a still pond leaves a boat slow`: no drops, speed after 10 s is below 8 px/s.
  - `a boat bounces off the edge`: set `vx` large, step 5 s, `x` stays inside `[r, width - r]`.
  - `a boat that touches a lily returns an event once, then waits 1.5 s`.
  - `a lily opens for a ripple and closes when still`: `open` above 0.8, then below 0.1 after 6 s.
  - `calm: true stops drift`: no ripples, positions do not change; ripples still push.
  - `resize keeps relative places`: share of `x` and `y` stays the same.
  - `a long dt of 5 s keeps every boat on the pond and finite`.
- [ ] **Step 2: Run** `npx vitest run tests/unit/pond-boats.test.js`. Expect FAIL.
- [ ] **Step 3: Implement.** Boats: push = `slope * 900`, drag `exp(-1.2 dt)`, slow own drift (random heading, 6 px/s) unless `calm`.
  Lily cell: `open` rises to 1 when `abs(at) > 0.02` or a boat touches; falls 0.25 per second.
  Place boats and lilies at fixed shares of the size. Cap `dt` at 1/20 inside `step`.
- [ ] **Step 4: Run** the same command. Expect PASS.
- [ ] **Step 5: Commit** `git commit -m "feat: add Paper Pond boats and lilies"`.

### Task 3: Flat pond page

**Files:** Create `paper-pond/index.html`, `paper-pond/main.js`, `paper-pond/flat.js`, `paper-pond/help.js`. Modify `vite.config.js`.

**Interfaces:**
- Consumes: Tasks 1 and 2; `createSound`, `INSTRUMENTS`, `SCALE` from `shared/sound.js`; `createSpud`, `fitCanvas`, `startLoop`, `attachPointers`, `mountButtons`, `mountHelp`.
- Produces: `drawFlat(ctx, { width, height, ripples, boats, lilies, spud, time })` in `flat.js`.
  `HELP` in `help.js` (title `How to play Paper Pond`, same shape as `marble-rain/help.js`).

- [ ] **Step 1: Add `paper-pond` to the Vite `input` list** and create `index.html` like `marble-rain/index.html`:
  title `Paper Pond | Curious Potato`, one `canvas role="img"` with `aria-label`, class `toy`.
- [ ] **Step 2: Implement `flat.js`.** Water gradient, ring shading from `ripples.height`, flat folded-paper boats, lilies by `open`.
  Spud draws in the boat with `spud: true` through `spud.draw(ctx, { x, y, r })`.
- [ ] **Step 3: Implement `main.js`.** Grid size 128 if `matchMedia('(pointer: coarse)')`, else 256.
  Tap: `ripples.drop` and a soft `playNote(SCALE[0] / 2, { instrument: 'bansuri' })`.
  Drag: `ripples.wake`, strength from speed (capped), no sound.
  Boat event: `playNote(lily.note, { instrument: 'bell' })` and `ripples.drop` at the lily.
  Start with one small drop. Pause the pond while help is open (`onOpen` clears touches). `calm` from `matchMedia`.
  Spud looks at the pointer and calls `react()` on a tap.
- [ ] **Step 4: Write `help.js`** with 4 items (tap, drag, boats and lilies, mute). Icons use the same style as Marble Rain.
- [ ] **Step 5: Verify** `npm run dev`, open `/paper-pond/` in the Chrome DevTools MCP, tap and drag, check no console errors.
  Close the page after the check.
- [ ] **Step 6: Commit** `git commit -m "feat: add the flat Paper Pond page"`.

### Task 4: Three.js view and fallback

**Files:** Create `paper-pond/scene.js`. Modify `paper-pond/main.js`, `package.json`.

**Interfaces:**
- Consumes: Tasks 1 to 3.
- Produces: `createScene(canvas, { size }) -> { resize(width, height), render({ ripples, boats, lilies, time }), dispose() }`.
  `main.js` calls `import('./scene.js')` only when WebGL2 exists. It throws if there is no WebGL2.

- [ ] **Step 1: Run** `npm install three` and note the exact version in `package.json`.
- [ ] **Step 2: Add a second canvas** under the 2D canvas in `index.html` (`aria-hidden`, `pointer-events: none`).
  The 2D canvas keeps the pointers and draws Spud. It stops drawing the flat pond when the scene works.
- [ ] **Step 3: Implement `scene.js`.** An orthographic camera over the pond. The water is a plane that uses a `DataTexture`
  (R32F) filled from `ripples.height` each frame; the shader lights it from the slope. Boats are folded-paper meshes
  with soft shadows. Lilies are petal meshes scaled by `open`. Import only the used `three` classes.
- [ ] **Step 4: Fallback in `main.js`.** If `import()` or `createScene` throws, keep the flat pond.
  On `webglcontextlost` call `preventDefault()` and switch to the flat pond. On `webglcontextrestored` build the scene again.
  Lower the pixel ratio by 0.25 (not below 1) when the frame time stays above 24 ms for 2 s.
- [ ] **Step 5: Verify** in the Chrome DevTools MCP: the scene shows, no console errors, and
  `WEBGL_lose_context.loseContext()` from `evaluate_script` gives the flat pond. Close the page.
- [ ] **Step 6: Commit** `git commit -m "feat: draw Paper Pond with Three.js"`.

### Task 5: Site wiring, docs and browser tests

**Files:** Create `tests/e2e/paper-pond.spec.js`. Modify `index.html`, `public/sitemap.xml`, `tests/e2e/site.spec.js`,
`tests/e2e/help.spec.js`, `README.md`, `docs/todo.md`. Create `docs/paper-pond-todo.md`.

- [ ] **Step 1: Add the home link** (`<li><a href="/paper-pond/">Paper Pond</a></li>`) and the sitemap URL.
  Update `site.spec.js` (the URL list and the toy list) and `help.spec.js` (the toys list).
- [ ] **Step 2: Write `paper-pond.spec.js`:** the page loads with no console errors;
  a tap starts an oscillator (count `OscillatorNode.prototype.start` as in `marble-rain.spec.js`);
  with `WebGL2RenderingContext` removed by `addInitScript`, the page still loads and a tap still sounds;
  with `reducedMotion: 'reduce'`, two screenshots of a still pond are equal.
- [ ] **Step 3: Update `README.md`** (a Paper Pond line in Toys). Add `docs/paper-pond-todo.md` ("No ideas yet.") and a row in `docs/todo.md`.
- [ ] **Step 4: Run** `npm test && npm run e2e`. Expect all pass. Run `graphify update .`.
- [ ] **Step 5: Commit** `git commit -m "feat: add Paper Pond to the site"`.
