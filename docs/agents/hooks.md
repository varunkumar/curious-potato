# Hooks and checks

One script does the doc checks for all tools: `scripts/check-docs.js`.

| Hook | File | When it runs |
| --- | --- | --- |
| Git pre-commit | `.githooks/pre-commit` | Before each commit. It checks the staged docs and runs `npm test`. |
| Claude Code | `.claude/settings.json` | After `Write` or `Edit`. It checks the docs that changed. |
| Codex | `.codex/hooks.json` | After `apply_patch`, `Edit` or `Write`. It checks the docs that changed. |

## How it works

- `npm install` runs `scripts/check-docs.js --install`. This adds a small shim to `.git/hooks/pre-commit`.
  The shim runs `.githooks/pre-commit`. Other git hooks, such as the Graphify hooks, stay in place.
- An agent hook that finds a problem exits with code 2 and prints the problem. The agent reads it and fixes the doc.
- Claude Code also has a Graphify hook that prints a reminder to query the graph first.

## Change a hook

1. Change the script or the hook file.
2. Keep the Claude Code and Codex hooks the same.
3. Add or update a test in `tests/unit/docs.test.js`.
4. Update this page.

Do not skip the pre-commit hook with `--no-verify`.
