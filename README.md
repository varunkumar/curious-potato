# Curious Potato

A website of small toys for touch and mouse. Spud, a curious potato, is the mascot.
The toys have sound, and use very little text on the screen.

Toys:

- **Key Garden** (`/key-garden/`) lets you play 61 keys with touch, a mouse, or MIDI.
  A microphone can detect one note at a time.
- **Song Bloom** (`/song-bloom/`) estimates parts of a song. Play the melody on piano or save the notes as text.
- **Jelly Choir** (`/jelly-choir/`): poke, drag or swipe seven jelly blobs to make them sing.
  Compose a tune on the lines, choose an instrument, seek, and save it as notes or WAV audio.
  Switch the chords and the beat on or off.
- **Marble Rain** (`/marble-rain/`): draw lines. Spud drops marbles from a cloud, and they ring the lines.
  A long line has a low note. Drag the cloud to aim. Tap a line to remove it.
  Catch the letter marbles in the basket. Then press the star and make words in 2 minutes.
  Press **அ** to make Tamil words.
- **Paper Pond** (`/paper-pond/`): tap or drag the water to make ripples. The ripples push 3 paper boats.
  When a boat touches a lily, the lily opens and rings a soft note. Spud rides in one boat.
  The pond uses Three.js. Without WebGL2, a flat pond takes its place.
- **Yarn Planet** (`/yarn-planet/`): swipe to spin the work. A small crochet toy grows, stitch by stitch.
- **Lantern Breath** (`/lantern-breath/`): hold to breathe in, release to breathe out. A lantern fills and floats.
  The glow sets a calm pace. Spud holds the string.
- **Gear Garden** (`/gear-garden/`) lets you connect gears to open flowers.
- **StillWing** (`/stillwing/`) lets you find the bird that stays still.
- **Rungs** (`/rungs/`): change one letter at a time to go down a word ladder. There are 3 levels, a hint and a daily puzzle.

In each toy, the **?** button opens the instructions.

The designs are in `docs/superpowers/specs/`. Ideas for later are in `docs/todo.md`. Rules for agents are in `AGENTS.md`.

## Scripts

Install with `npm install`. Use Node 24.

| Script | Result |
| --- | --- |
| `npm run dev` | Starts the development server. |
| `npm run build` | Builds the site into `dist/`. |
| `npm test` | Runs the unit tests. |
| `npm run e2e` | Builds the site and runs the browser tests on an available local port. |

Before the first browser test, run `npx playwright install chromium webkit`.

## Graphify

Graphify makes a knowledge graph of the code, for agents and people.

1. Install it with `uv tool install graphifyy` or `pipx install graphifyy`.
2. Run `graphify update .` to make the graph in `graphify-out/`.
3. Run `graphify hook install` to make the graph again after each commit and checkout.
4. Run `graphify query "<question>"` to ask about the code.

## Add a toy

1. Make a folder with the name of the toy. Add `index.html` and `main.js`.
2. Add the page to `build.rolldownOptions.input` in `vite.config.js`.
3. Add a link to the toy in the home page, `index.html`.
4. Add the full URL of the toy to `public/sitemap.xml`.

Put code that two or more toys use in `shared/`.

## Deploy

The site is a Cloudflare Worker with static assets. The settings are in `wrangler.jsonc`.
A push to `main` deploys the site with Cloudflare Workers Builds. For a manual deploy:

1. Run `npx wrangler login` one time.
2. Run `npm run build`.
3. Run `npx wrangler deploy`.

The address is `https://curious-potato.varunkumar.dev`.
After a deploy, make sure that `/robots.txt` is plain text and `/sitemap.xml` is XML.
