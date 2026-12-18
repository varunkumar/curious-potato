# Commands

| Command | Result |
| --- | --- |
| `npm install` | Installs the tools and the git pre-commit hook. Use Node 24. |
| `npm run dev` | Starts the development server. |
| `npm test` | Runs the unit tests (Vitest, `tests/unit/`). |
| `npm run e2e` | Builds the site and runs the browser tests on an available local port (`tests/e2e/`). |
| `npm run build` | Builds the site into `dist/`. |
| `npm run docs` | Checks all docs (length, em dashes, sentence length). |
| `node scripts/make-og.js` | Makes `public/og.png`, the picture of link previews. |

Run `npm test` and `npm run e2e` before you say that a change works.

Before the first browser test, run `npx playwright install chromium webkit`.

## Deploy

Cloudflare Workers Builds builds each pull request and deploys `main`.
`README.md` has the steps for a manual deploy.
