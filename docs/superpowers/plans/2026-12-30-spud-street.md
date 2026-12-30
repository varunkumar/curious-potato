# Spud Street Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A toy that shows one street in three looks, and a `render-styles` skill that shares its prompt words.

**Architecture:** Pure data modules hold looks, layers, cameras and the prompt. A lazy Three.js scene reads that state.
Spud stays a ray marched picture, redrawn for the camera angle.

**Tech Stack:** Plain ES modules, Three.js 0.187, WebGL2, Web Audio, Vite, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-30-spud-street-design.md`

## Global Constraints

- No UI framework and no new dependency. Three.js addons are permitted.
- Each doc and skill file has 200 lines or less and no em dash. Docs use Simplified Technical English.
- The vehicle is a small auto rickshaw. The street is an Indian city in the monsoon. Sign text is our own.
- Art is code or original generated images. Images total at most 1.5 MB, in `public/spud-street/`.
- At least 30 frames per second on the owner's phone with all cinematic layers on.
- With reduced motion, the street stops and orbit does not turn.
- No WebGL2 or a lost context: a flat picture with flat Spud. Copy prompt still works.
- Spud in other toys looks the same as before.

## Review Focus

- Fast taps on looks and layers while images load: the last choice wins, with no error.
- Clipboard refused or absent: the prompt still shows and a person can select it.
- A narrow phone (375 px): the controls do not cover the corner buttons or Spud.
- An image fails to load: the plain color stays.
- A hidden tab, then return: no jump in position and no stuck sound.

## Tasks

### Task 1: Spud view inputs (risk test first)

**Files:** Modify `shared/spud-3d.js`. Test `tests/unit/spud-view.test.js`.

**Interfaces:** `createBody().render(pose, side)` accepts
`{ yaw = 0, pitch = 0, light = [1, 0.93, 0.82], rim = 0, floor = 1 }` in addition to the current pose.
Angles are radians. Export `viewKey(pose, size) -> string`, the redraw key, with yaw in 72 steps.

- [ ] Before the change, screenshot Spud in Marble Rain and Paper Pond.
- [ ] Test: `viewKey` differs for yaw 0 and yaw 0.2. It is equal for yaw 0 and 0.01. Missing inputs equal the defaults.
- [ ] Rotate the ray around Spud's center for `yaw` and `pitch`, so arms, stem and leaf turn too.
- [ ] Run `npm test`. Compare new screenshots with the old ones. Expected: no visible change.
- [ ] **Gate:** render Spud in a plain auto rickshaw at the six angles. Show the picture to the owner before Task 4.
- [ ] Commit.

### Task 2: State and prompt

**Files:** Create `spud-street/layers.js`, `camera.js`, `prompt.js`. Test `tests/unit/street-prompt.test.js`.

**Interfaces:**
- `LOOKS = [{ id, name, phrase, layers: [{ id, label, phrase, check }] }]`, ids `cinematic`, `miniature`, `pixel`.
- `CAMERAS = [{ id, label, phrase }]`, ids `chase`, `side`, `low`, `top`, `iso`, `orbit`.
- `initialState()`, `setLook(state, id)`, `toggleLayer(state, id)`, `setCamera(state, id)` return `{ look, camera, on: string[] }`.
- `viewOf(cameraId, t) -> { position: [x,y,z], target: [x,y,z], fov, ortho: boolean, yaw, pitch }`.
- `buildPrompt(state) -> string`.

- [ ] Test: the initial state is cinematic, chase, no layers. `setLook` clears layers and keeps the camera.
- [ ] Test: two toggles restore the state. An unknown id leaves the state unchanged.
- [ ] Test: only `iso` is `ortho`. Only `orbit` changes with `t`.
- [ ] Test: the prompt holds the look, camera and each active phrase and check, in list order. No inactive phrase.
- [ ] Implement with the labels of the spec tables. Run `npm test`. Commit.

### Task 3: The skill

**Files:** Create `skills/render-styles/SKILL.md` and `references/{techniques,cinematic,miniature,pixel,camera,images}.md`.
Test `tests/unit/street-skill.test.js`.

- [ ] Read the `superpowers:writing-skills` skill.
- [ ] Test: each `phrase` of `LOOKS` and `CAMERAS` is in `references/<look>.md` or `camera.md`.
- [ ] Write the files with the content of the spec table. `SKILL.md` has `name` and `description` frontmatter.
- [ ] Test the skill once: one cheap subagent gets a PixdeX request and only the skill. Check the prompt shape.
- [ ] Run `npm test`. Commit. Task 7 makes the link.

### Task 4: Page, controls and flat view

**Files:** Create `spud-street/{index.html,main.js,help.js,flat.js}`, `docs/spud-street-todo.md`.
Modify `shared/pages.js` (group `calm`), `vite.config.js`, `index.html`, `public/sitemap.xml`, `docs/todo.md`, `README.md`.
Test `tests/e2e/spud-street.spec.js`.

**Interfaces:** `drawFlat(ctx, { width, height, state, time, spud })`. `body.dataset.view` is `gl` or `flat`.

- [ ] E2E tests: three look buttons with `aria-pressed`, six camera buttons, layer buttons that match the look.
- [ ] E2E test: Copy prompt shows a panel with the `buildPrompt` text, also with the clipboard refused.
- [ ] E2E test: with `getContext('webgl2')` returning null, the view is `flat` and Copy prompt works.
- [ ] E2E test: at 375 px, no control overlaps Home, Mute, Help or Share.
- [ ] Implement with `mountButtons`, `mountHelp`, `mountShare`, `fitCanvas`, `startLoop`, as `paper-pond/main.js` does.
- [ ] Run `npm test` and `npm run e2e`. Commit.

### Task 5: Scene and cinematic layers

**Files:** Create `spud-street/scene.js`, `street.js`, `cinematic.js`, `assets.js`.

**Interfaces:**
- `createScene(canvas, { spudBody }) -> { setState(state), resize(w,h), render({ time, calm }), dispose() }`.
- `loadImage(name) -> Promise<HTMLCanvasElement|null>`. It draws `/spud-street/<name>.svg` at a fixed size.

- [ ] Build the grey box street, cart and Spud plane. All six cameras use `viewOf`.
- [ ] Add the ten layers one at a time. Each one is a switch that `setState` can turn off with no leftovers.
- [ ] After each layer, screenshot it off and on. A person must see the difference.
- [ ] E2E test: no console error after each look, layer and camera, and after fast repeated taps.
- [ ] Run tests. Commit.

### Task 6: Miniature and pixel layers

**Files:** Create `spud-street/miniature.js`, `pixel.js`. Modify `scene.js`.

- [ ] Add the five miniature layers. Screenshot each off and on.
- [ ] Add the seven pixel layers with a low resolution target and a small palette pass. Screenshot each.
- [ ] Extend the Task 5 e2e test to these looks. Run tests. Commit.

### Task 7: Images, rule change and skill link

**Files:** Create `public/spud-street/*.svg`. Modify `AGENTS.md`, `docs/agents/code-rules.md`, `README.md`.

- [ ] Dispatch **one** Opus subagent with `references/images.md` and the file list. It writes all SVG files.
- [ ] Review one screenshot of the street. Ask for one fix round at most.
- [ ] Unit test: each name in `assets.js` has a file, and the total is at most 1.5 MB.
- [ ] Change the art rule to: "Make art in code, or use generated images that are original. Make all sound in code."
- [ ] `ln -s ~/projects/curious-potato/skills/render-styles ~/.claude/skills/render-styles`. Do not replace an existing path.
- [ ] Run tests. Commit.

### Task 8: Sound, speed and finish

**Files:** Create `spud-street/sound.js`. Modify `main.js`, `docs/spud-street-todo.md`.

- [ ] Add a soft motor and rain with Web Audio. Stop them on mute, on a hidden tab and with the help panel open.
- [ ] Lower the pixel ratio after 2 seconds of frames over 34 ms, as Paper Pond does.
- [ ] Run `npm test` and `npm run e2e`. Run `graphify update .`.
- [ ] Ask the owner to check the frame rate on the phone with all cinematic layers on.
- [ ] Commit. Push and open a pull request only if the owner asks.
