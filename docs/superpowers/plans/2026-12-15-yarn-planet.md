# Yarn Planet Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Yarn Planet: a swipe spins a growing 3D crochet object, stitch by stitch.

**Architecture:** Pure modules make the data: patterns, stitch layout, work progress. A Three.js scene draws each stitch as an instance. A Canvas 2D view is the fallback. Spud is drawn on a 2D canvas under the transparent 3D canvas, so yarn covers him.

**Tech Stack:** Plain JavaScript (ES modules), Three.js (WebGL2), Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-15-yarn-planet-design.md`

## Global Constraints

- Follow `AGENTS.md`. No UI framework. Pure logic has no DOM. `scene.js` is the only file that imports `three`.
- Nine objects: strawberry, mushroom, carrot, cupcake, pumpkin, bunny, doll, keychain, heart.
- At most 1500 stitches for each object.
- Buttons are icons with an `aria-label`. Instructions only in `yarn-planet/help.js` (more than 5 list items).
- A fallback for no WebGL2 and for a lost context. Reduced motion stops idle sway and hook idle motion.
- Docs, comments and commits: ASD-STE100, no em dashes, docs at most 200 lines.
- End each commit message with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Run `npm test` and `npm run e2e` before each claim that work is done.

## Review Focus

- A huge spin in one event lays stitches in order, never past the end, never twice (Task 3).
- Zero, negative and `NaN` spin lay nothing and do not crash (Task 3).
- A part that attaches to a missing parent or round is an error, not a silent gap (Task 1).
- A lost context keeps the progress and shows the flat view (Task 6).
- A change of object mid-work starts clean, with no old stitches (Task 4).
- Phone sizes 320 x 568 and 568 x 320: buttons do not overlap or leave the screen (Task 4).

## File Structure

- `yarn-planet/patterns.js`: pattern data and `validatePattern`.
- `yarn-planet/stitches.js`: `layoutStitches`, `focusOf`. Pure geometry.
- `yarn-planet/work.js`: `createWork`. Pure progress.
- `yarn-planet/flat.js`: Canvas 2D fallback view.
- `yarn-planet/scene.js`: Three.js view.
- `yarn-planet/main.js`, `index.html`, `help.js`: page, loop, buttons, help.
- Tests: `tests/unit/yarn-*.test.js`, `tests/e2e/yarn-planet.spec.js`.

### Task 1: Pattern data

**Files:** Create `yarn-planet/patterns.js`, `tests/unit/yarn-patterns.test.js`.

**Interfaces:**
- Produces: `PATTERNS: Pattern[]`, `validatePattern(p): string[]` (empty when valid).
- `Round = { n, r, y }`: stitch count, radius, height in the part (units: 1 is about one stitch width times 6).
- `Part = { id, color, rounds: Round[], attach?: { to, round, yaw, tilt } }`. `attach.to` is a part id, `round` an index in that part, `yaw` the angle around its axis, `tilt` the angle of the new axis from the parent axis (0 is up, PI/2 is outward).
- `Pattern = { id, name, icon, parts }`. `icon` is SVG path text. `name` is the button label (for example `Strawberry`).

- [ ] **Step 1: Write the failing tests.** `PATTERNS.map((p) => p.id)` equals the nine ids in the order of Global Constraints. Each `validatePattern(p)` equals `[]`. Each root part has no `attach`. `validatePattern` returns a message for: first round `n` outside 4 to 8, a round with `n` above double or below half of the previous `n`, an `attach.to` that is not an earlier part, an `attach.round` out of range, and a color that is not `#rrggbb`.
- [ ] **Step 2: Run** `npx vitest run tests/unit/yarn-patterns.test.js`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** both exports. Author the round tables so that each object is easy to recognize: wide then narrow rounds (strawberry, pumpkin), a cone (carrot), a cap on a stem (mushroom). The heart is a tip part with two lobe parts attached at its top round, `yaw` 0 and PI, `tilt` 0.6. The bunny has two ears, the doll two arms, hair and a dress.
- [ ] **Step 4: Run the test.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: add Yarn Planet patterns`.

### Task 2: Stitch layout

**Files:** Create `yarn-planet/stitches.js`, `tests/unit/yarn-stitches.test.js`.

**Interfaces:**
- Consumes: `PATTERNS`.
- Produces: `MAX_STITCHES = 1500`; `layoutStitches(pattern): Stitch[]`; `focusOf(stitches, laid): { x, y, z, radius }`.
- `Stitch = { x, y, z, yaw, pitch, w, h, color, part, round, index }`. The array is in build order: parts in order, rounds in order, `index` 0 to `n - 1`. A round starts half a stitch after the one below, so stitches stagger.
- `focusOf` gives the center of the laid stitches and the radius that holds them (`laid` 0 gives the first stitch and a small radius).

- [ ] **Step 1: Write the failing tests.** For every pattern: length equals the sum of all `n`; length is at most `MAX_STITCHES`; build order is non-decreasing in (part, round, index); no value is `NaN`. For the heart: the first stitch of each lobe lies within `1.5 * rounds[0].r` of the tip's top round rim. `focusOf(stitches, 0).radius` is above 0. `focusOf(stitches, stitches.length).radius` is at least the largest distance from the center to any stitch minus 1e-6.
- [ ] **Step 2: Run** `npx vitest run tests/unit/yarn-stitches.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement** both functions. Stitch `w` is circumference over `n`; `h` is the height step to the next round; `pitch` follows the slope of the radius. A part with `attach` is rotated by `tilt` and `yaw` and moved to the rim of the parent round.
- [ ] **Step 4: Run the test.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: lay out the stitches of a pattern`.

### Task 3: Work progress

**Files:** Create `yarn-planet/work.js`, `tests/unit/yarn-work.test.js`.

**Interfaces:**
- Consumes: `Stitch[]` from Task 2.
- Produces: `MAX_ROUNDS_PER_SECOND = 3`; `createWork(stitches): { total, laid, done, spin(radians, dt): number }`. `spin` returns the count of stitches that this call laid. `laid` and `done` are getters.

- [ ] **Step 1: Write the failing tests** with the strawberry layout. `spin(2 * Math.PI, 1)` returns the `n` of round 0 and `laid` equals it. `spin(100 * 2 * Math.PI, 1)` on a new work lays exactly the stitches of the first `MAX_ROUNDS_PER_SECOND` rounds. Repeated large spins end with `laid === total`, `done === true`, and a later spin returns 0. Spin `-2 * Math.PI` lays as many as `2 * Math.PI`. Spins of `0`, `NaN`, `Infinity` and `dt` of `0` return 0 and do not change `laid`. Ten spins of `0.37` radians lay the same total as one spin of `3.7`.
- [ ] **Step 2: Run** `npx vitest run tests/unit/yarn-work.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement** `createWork`. Keep a fractional count. One turn of `|radians|` lays one round: `turns * n` stitches of the current round. Clamp `turns` to `MAX_ROUNDS_PER_SECOND * dt`. Ignore non-finite input.
- [ ] **Step 4: Run the test.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: add the work progress of Yarn Planet`.

### Task 4: Page, flat view, sound, buttons, help

**Files:** Create `yarn-planet/index.html`, `main.js`, `flat.js`, `help.js`, `tests/e2e/yarn-planet.spec.js`. Modify `vite.config.js`, `index.html` (home list), `public/sitemap.xml`, `tests/e2e/site.spec.js`, `tests/e2e/help.spec.js`, `docs/todo.md`. Create `docs/yarn-planet-todo.md`.

**Interfaces:**
- Produces: `drawFlat(ctx, { width, height, stitches, laid, spin, spud }): void` in `flat.js`. It projects with a simple side view, draws back stitches first, and rotates by `spin`.
- The page is `/yarn-planet/`. `?object=<id>` picks the object. The canvas `data-layer="2d"` has `data-laid` set each frame to `work.laid`.

- [ ] **Step 1: Write the failing e2e tests** in `yarn-planet.spec.js`, copying the `open` helper of `paper-pond.spec.js` (it counts oscillator starts and can delete `WebGL2RenderingContext`). Tests: the page loads with no errors; a circular mouse drag raises `data-laid` above 0 and plays a sound; the same with no WebGL2; a button named `Heart` sets the object, resets `data-laid` to 0, and a second object button does the same; `?object=heart` starts with the heart. Add `'/yarn-planet/'` to `site.spec.js` (sitemap list, link check) and `help.spec.js`.
- [ ] **Step 2: Run** `npm run e2e -- yarn-planet`. Expected: FAIL (404).
- [ ] **Step 3: Build the page.** Follow `paper-pond/main.js`: `fitCanvas`, `startLoop`, `attachPointers`, `mountButtons`, `mountHelp`, `createSpud`. A drag turns into `radians = angle swept around the canvas center`; call `work.spin(radians, dt)` in the loop. Add one button per pattern (`aria-label` is `pattern.name`) in a bottom row. Play `sound.playNote(SCALE[i], { instrument: 'bell' })` for a laid stitch, at most one per 40 ms. Draw Spud with the 2D canvas under the 3D canvas layer. Add the toy to `vite.config.js`, the home list and the sitemap. Write `help.js` in the shape of `paper-pond/help.js` (title `How to play Yarn Planet`, at least 6 items: swipe, object buttons, sound, home, and the finished object). Write the todo file and the master row.
- [ ] **Step 4: Run** `npm test && npm run e2e`. Expected: PASS.
- [ ] **Step 5: Run** `graphify update .` and commit `feat: add the Yarn Planet page with a flat view`.

### Task 5: 3D scene

**Files:** Create `yarn-planet/scene.js`. Modify `main.js`.

**Interfaces:**
- Consumes: `Stitch[]`, `focusOf`.
- Produces: `createScene(canvas, { stitches }): { setPixelRatio(r), resize(w, h), render({ laid, spin, time, calm }), toScreen(x, y, z): { x, y }, dispose() }`. `render` shows stitches `0..laid-1`.

- [ ] **Step 1: Write the failing e2e test.** On a page with WebGL2, after a drag, `document.body.dataset.view` is `gl` and `data-laid` is above 0, with no console errors.
- [ ] **Step 2: Run** `npm run e2e -- yarn-planet`. Expected: FAIL.
- [ ] **Step 3: Implement** `createScene` with one `InstancedMesh` for the laid stitches (set `count = laid`), a canvas-made yarn texture and normal detail, a second faint mesh for the not-yet-laid stitches (opacity about 0.12), and a camera that eases toward `focusOf` with close framing. Per-instance color comes from `Stitch.color`. A new stitch squashes in over about 150 ms. Make `main.js` load `scene.js` with a dynamic import, in the same way as Paper Pond, with `data-view` set to `flat` or `gl`.
- [ ] **Step 4: Run** `npm test && npm run e2e`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: draw Yarn Planet in 3D`.

### Task 6: Finish, hook, reduced motion, lost context

**Files:** Modify `scene.js`, `main.js`, `flat.js`, `help.js`, `tests/e2e/yarn-planet.spec.js`.

- [ ] **Step 1: Write the failing e2e tests.** (a) With `reducedMotion: 'reduce'`, two screenshots of a finished object, 400 ms apart, are equal. (b) After `WEBGL_lose_context.loseContext()`, `data-view` is `flat` and `data-laid` keeps its value. (c) After `restoreContext()`, `data-view` is `gl` again. (d) At 320 x 568 and 568 x 320 the object canvas is not empty (a pixel check at the center differs from the background).
- [ ] **Step 2: Run** `npm run e2e -- yarn-planet`. Expected: FAIL.
- [ ] **Step 3: Implement.** A crochet hook mesh moves to the newest stitch. When `done`, the object sways like a keychain and the end tune plays (a rising run of `SCALE` notes, instrument `bell`). With `calm`, no sway and no idle hook motion. Reuse the lost-context and slow-frame code of `paper-pond/main.js` (drop pixel ratio in steps of 0.25).
- [ ] **Step 4: Run** `npm test && npm run e2e`. Expected: PASS.
- [ ] **Step 5: Check by eye** with Chrome DevTools MCP: all nine objects, close-up look, no stutter. Close the pages after.
- [ ] **Step 6: Run** `graphify update .` and commit `feat: finish Yarn Planet`.
