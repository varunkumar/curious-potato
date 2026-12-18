# Layout

- `index.html`, `home/`: the home page.
- `<toy>/`: one folder and one page for each toy.
- `shared/`: code that two or more toys use.
- `public/`: `robots.txt`, `sitemap.xml`, `og.png`, the 404 page and the icon.
- `scripts/`: build, check and data scripts.
- `tests/unit/`, `tests/e2e/`: the tests.
- `.githooks/`: the git hooks. `.claude/` and `.codex/`: the agent hooks.
- `docs/`: designs, plans and to-do lists.

## Shared code

| File | Use |
| --- | --- |
| `pages.js` | The list of pages, groups, taglines and descriptions. |
| `analytics.js` | Google Analytics with Consent Mode. |
| `buttons.js` | The home and mute buttons. |
| `help.js` | The help button and its panel. |
| `tooltips.js` | Gives each icon control a tooltip. |
| `share.js`, `share-card.js` | The share button and the PNG card. |
| `spud.js`, `spud-3d.js` | Spud, the mascot. |
| `sound.js`, `wav.js` | Sound. |
| `input.js`, `canvas.js`, `colors.js`, `base.css` | Input, canvas, colors and base styles. |

## Add a toy

1. Make a folder with the name of the toy. Add `index.html` and `main.js`.
2. Add the toy to `TOYS` in `shared/pages.js`. Give it a group, a tagline and a description.
3. Add the page to `build.rolldownOptions.input` in `vite.config.js`.
4. Add the toy to its group in `index.html`, and to `public/sitemap.xml`.
5. Add `help.js`, the shared buttons, and a share button if the toy has a result.
6. Add `docs/<toy>-todo.md` and a row in `docs/todo.md`.
7. Run `npm test`. The unit tests tell you what is missing.
