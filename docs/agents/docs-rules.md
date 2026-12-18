# Docs rules

- Use ASD-STE100 Simplified Technical English in docs, comments, commits and PR descriptions.
- Do not use em dashes. Use commas, periods, colons, parentheses or hyphens.
- Keep each doc at 200 lines or less. This includes `README.md` and each page in `docs/agents/`.
- Keep each sentence at 25 words or less. The check applies to `README.md`, `AGENTS.md`, `CLAUDE.md` and `docs/agents/`.
- `AGENTS.md` is a short main page. Put details in `docs/agents/<topic>.md` and link to them.
- `README.md` covers the technical details of the site. It is not a rules page.
- Use one term for one thing. Use active voice and simple tenses.
- Write one instruction in each step. Use a list for steps.
- Code, names and quoted text stay as they are.

## Checks

`scripts/check-docs.js` enforces these rules. It runs in `npm test`, in the git pre-commit hook and in the agent hooks.
Run `npm run docs` to check all docs.

The design and plan docs in `docs/superpowers/` only get the length and em dash checks.
