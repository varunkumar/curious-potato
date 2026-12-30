# AGENTS.md

Rules for agents that work in this repository. Claude Code and Codex both read this file.
`README.md` tells what the site is and how it works.

Read this page first. Then open the detail page that fits your task.

## Always

- Run `npm test` and `npm run e2e` before you say that a change works.
- Use plain JavaScript (ES modules), HTML and CSS. Do not add a UI framework.
- Make art in code, or use generated images that are original. Make sound in code. Use a CC0 recording only where code cannot make it sound real.
- All names, art and sound must be original. A CC0 recording is the exception. List its source beside the file.
- Write in ASD-STE100 Simplified Technical English. Do not use em dashes.
- Keep each doc at 200 lines or less.
- Do not edit `dist/` or `graphify-out/`. Git does not track them.

## Detail pages

| Page | Read it when you... |
| --- | --- |
| [docs/agents/commands.md](docs/agents/commands.md) | run, build or test the site |
| [docs/agents/layout.md](docs/agents/layout.md) | look for a file or add a toy |
| [docs/agents/code-rules.md](docs/agents/code-rules.md) | write toy code |
| [docs/agents/ui-rules.md](docs/agents/ui-rules.md) | add a button, help text, a tooltip or a share button |
| [docs/agents/web-rules.md](docs/agents/web-rules.md) | change a page head, the sitemap or analytics |
| [docs/agents/docs-rules.md](docs/agents/docs-rules.md) | write or change a doc |
| [docs/agents/hooks.md](docs/agents/hooks.md) | change a hook or a check |
| [docs/agents/graphify.md](docs/agents/graphify.md) | ask a question about the code |

## Other docs

- `docs/todo.md`: the master to-do list. It links to one list for each toy.
- `docs/rungs-words.md`: how the word lists of Rungs are made. Read it before you change them.
- `docs/superpowers/`: designs and plans.
