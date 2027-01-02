# Curious Potato

A website of small toys for touch and mouse. Spud, a curious potato, is the mascot.
The toys have sound and use very little text. Art is made in code or is an original generated image. Sound is made in code, but for a few CC0 animal and sea recordings.

The site is at `https://curious-potato.varunkumar.dev`.
Rules for agents are in `AGENTS.md`. Ideas for later are in `docs/todo.md`.

## Toys

| Toy | Path | What it does |
| --- | --- | --- |
| Key Garden | `/key-garden/` | Play 61 keys with touch, a mouse or MIDI. A microphone detects one note. |
| Song Bloom | `/song-bloom/` | Estimates the parts of a song. Play the melody or save the notes as text. |
| Jelly Choir | `/jelly-choir/` | Poke seven jelly blobs to make them sing. Compose a tune and save it as notes or WAV. |
| Marble Rain | `/marble-rain/` | Draw lines. Marbles ring them. Catch letters and make words. English and Tamil. |
| Rungs | `/rungs/` | Change one letter at a time to go down a word ladder. It has 3 levels and a daily puzzle. |
| Math Copter | `/math-copter/` | Fly to answers in number, fraction and integer puzzles. |
| Pip Hops | `/pip-hops/` | Use your voice or buttons to move Pip and copy rhythms. |
| StillWing | `/stillwing/` | Find the bird that stays still. |
| Gear Garden | `/gear-garden/` | Connect gears to open flowers. |
| Paper Pond | `/paper-pond/` | Make ripples. Paper boats ring the lilies. Uses Three.js. |
| Yarn Planet | `/yarn-planet/` | Swipe to spin the work. A crochet toy grows, stitch by stitch. |
| Pocket Worlds | `/pocket-worlds/` | Twelve scenes. Switch styles, layers and cameras. Copy a prompt. |
| Lantern Breath | `/lantern-breath/` | Hold to breathe in and release to breathe out. A lantern fills and floats. |

The home page groups the toys: Make a scene, Make music, Play and puzzle, Watch and relax.
In each toy, the **?** button opens the instructions.

## Architecture

The site is a static multi-page app. There is no server code and no UI framework.

- Vite 8 builds the pages. Each toy is one HTML entry in `vite.config.js`.
- Each toy has `index.html`, `main.js` and `help.js`. Toy logic is pure, so Vitest can test it.
- `shared/` has the code that toys use together (buttons, help, sound, Spud, share, analytics).
- Three.js draws Spud and Paper Pond. A toy falls back to flat drawing without WebGL2.
- Sound uses the Web Audio API. Samples are made in code. `public/pocket-worlds/sounds/SOURCES.md` lists the recordings.
- Cloudflare Workers serves the files in `dist/` as static assets (`wrangler.jsonc`).

## One list of pages

`shared/pages.js` is the only list of pages. It has the name, path, group, tagline and description of each page.
These parts read it:

- `scripts/vite-head.js`, a Vite plugin. It adds the description, canonical link, theme color,
  Open Graph and Twitter tags, the analytics script, a `noscript` message and a hidden `h1`.
- The unit tests. They check each page, its title, its description and the sitemap.
- The e2e tests. They check each page for the shared buttons and the head.

The home page (`index.html`) is written by hand. A unit test checks that it links to each toy.

## Shared page parts

Each toy page has the same parts. `tests/e2e/consistency.spec.js` checks them.

- Home button, top left. Mute button, top right.
- Help button: opens a panel with the instructions (`shared/help.js`).
- Share button: makes a PNG card (`shared/share.js`).
- Tooltips: `shared/tooltips.js` copies each `aria-label` of an icon control to its `title`.

## Sharing

The share button draws a 1080 by 1080 card on a canvas: the toy name, a picture of the result, Spud and the address.
A WebGL canvas is blank after its frame, so the card is drawn in the next animation frame.
A phone with file sharing opens the share sheet. Other browsers save the PNG.
Key Garden and Song Bloom have no share button because they have no result to show.

`public/og.png` is the picture for link previews. Run `npm run og` to make it again.
The script draws it in Chromium with `drawBanner` of `shared/share-card.js`.

## Analytics and privacy

The site uses Google Analytics 4 (`shared/analytics.js`). The ID is in `shared/pages.js`.

- Google Analytics sets its cookies. The site shows no banner. Ad features are off.
- The script loads when the browser is idle.
- Local hosts, preview hosts, Do Not Track and Global Privacy Control send nothing.
- Events: page views and one `share` event with the toy name and method.

## Search engines

- `public/robots.txt` follows RFC 9309 and links to the sitemap.
- `public/sitemap.xml` lists the home page and each toy. A unit test compares it to `shared/pages.js`.
- `public/404.html` has `noindex`.

## Scripts

Install with `npm install`. Use Node 24. The install also adds the git pre-commit hook.

| Script | Result |
| --- | --- |
| `npm run dev` | Starts the development server. |
| `npm run build` | Builds the site into `dist/`. |
| `npm test` | Runs the unit tests (Vitest). |
| `npm run e2e` | Builds the site and runs the browser tests (Playwright). |
| `npm run docs` | Checks all docs. |
| `npm run og` | Makes `public/og.png`. |

Before the first browser test, run `npx playwright install chromium webkit`.
The browser tests run in Chromium, on a desktop size and a phone size.

## Docs checks

`scripts/check-docs.js` checks the Markdown files. It follows these rules:

- Each doc has 200 lines or less.
- No doc has an em dash.
- `README.md`, `AGENTS.md`, `CLAUDE.md` and `docs/agents/` have no sentence of more than 25 words.

The check runs in `npm test`, in the git pre-commit hook and in the hooks of Claude Code and Codex.
The docs use ASD-STE100 Simplified Technical English.

## Hooks

| Hook | File |
| --- | --- |
| Git pre-commit: checks the staged docs and runs the unit tests | `.githooks/pre-commit` |
| Claude Code: checks changed docs after each edit | `.claude/settings.json` |
| Codex: checks changed docs after each edit | `.codex/hooks.json` |

`AGENTS.md` is the main rules page. `CLAUDE.md` imports it. Codex reads it directly.
The details are in `docs/agents/`.

## Add a toy

1. Make a folder with the name of the toy. Add `index.html` and `main.js`.
2. Add the toy to `TOYS` in `shared/pages.js`.
3. Add the page to `build.rolldownOptions.input` in `vite.config.js`.
4. Add a link in `index.html` and a line in `public/sitemap.xml`.
5. Add `help.js`, the shared buttons and, if the toy has a result, a share button.
6. Run `npm test`. A failing test tells you what is missing.

## Graphify

Graphify makes a knowledge graph of the code, for agents and people.

1. Install it with `uv tool install graphifyy` or `pipx install graphifyy`.
2. Run `graphify update .` to make the graph in `graphify-out/`.
3. Run `graphify hook install` to make the graph again after each commit and checkout.
4. Run `graphify query "<question>"` to ask about the code.

## Deploy

A push to `main` deploys the site with Cloudflare Workers Builds. For a manual deploy:

1. Run `npx wrangler login` one time.
2. Run `npm run build`.
3. Run `npx wrangler deploy`.

After a deploy, make sure that `/robots.txt` is plain text and `/sitemap.xml` is XML.
