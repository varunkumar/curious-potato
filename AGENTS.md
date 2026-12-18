# AGENTS.md

Rules for agents that work in this repository. `README.md` tells what the site is.

## Commands

| Command | Result |
| --- | --- |
| `npm install` | Installs the tools. Use Node 24. |
| `npm run dev` | Starts the development server. |
| `npm test` | Runs the unit tests (Vitest, `tests/unit/`). |
| `npm run e2e` | Builds the site and runs the browser tests on an available local port (`tests/e2e/`). |
| `npm run build` | Builds the site into `dist/`. |

Run `npm test` and `npm run e2e` before you say that a change works.

## Layout

- `index.html`, `home/`: the home page.
- `<toy>/`: one folder and one page for each toy.
- `shared/`: code that two or more toys use (Spud, sound, input, canvas, buttons, help, colors).
- `public/`: `robots.txt`, `sitemap.xml`, 404 page and icon.
- `docs/superpowers/`: designs and plans.
- `docs/todo.md`: the master to-do list. It links to one list for each toy.
- `docs/rungs-words.md`: how the word lists of Rungs are made. Read it before you change them.

## Code rules

- Use plain JavaScript (ES modules), HTML and CSS. Do not add a UI framework.
- Keep toy logic pure, with no DOM, so that unit tests can use it.
- Each toy loads only its own code and `shared/`.
- Make all art and sound in code. All names, art and sound must be original.
  Third-party data must be public domain or CC0 (example: the word lists of Marble Rain).
  `node scripts/tamil-words.js` makes the Tamil list. Add words to `scripts/tamil-common.txt`.
- A toy has no accounts or saved scores. Buttons are icons with an `aria-label`.
  Each icon button also has a tooltip: a `title` with the same text as the `aria-label`.
- Each toy page shows the name of the toy and Spud, as the home page does.
- Instructions are only in the help panel (`shared/help.js`), behind the help button.
  Each toy has a `help.js`. Update it when a control changes.
  Marble Rain shows stars for one round only.
- A toy must work with touch and mouse, and must not stutter on a phone.
- A WebGL toy must have a fallback for no WebGL2 and for a lost context.
- With reduced motion, stop idle motion.

## Docs rules

- Use ASD-STE100 Simplified Technical English in docs, comments, commits and PR descriptions.
- Do not use em dashes.
- Keep each doc at 200 lines or less. `scripts/check-docs.js` enforces this in `npm test`,
  in a git pre-commit hook (`npm install` adds it) and in a Claude Code hook.

## Deploy

Cloudflare Workers Builds builds each pull request and deploys `main`. See `README.md` for a manual deploy.

## graphify

This project has a knowledge graph in `graphify-out/`. Git does not track it.

- If `graphify-out/graph.json` is not there, run `graphify update .`.
- For a codebase question, run `graphify query "<question>"` before you search or read source files.
- Use `graphify path "<A>" "<B>"` for relations and `graphify explain "<concept>"` for one concept.
- Read `graphify-out/GRAPH_REPORT.md` only for a broad architecture review.
- After you change code, run `graphify update .`. It uses no API.
