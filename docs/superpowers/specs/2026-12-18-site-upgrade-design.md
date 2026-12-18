# Site upgrade: design

Date: 2026-12-18. Status: approved in chat (analytics and share approved, the rest by default).

## Intent

Make the site easier to find, easier to share and easier to keep. Nine changes:

1. Group the toys on the home page. Give design options.
2. Add Google Analytics (measurement ID `G-TJWVHSE8P7`).
3. Review all pages with web guidance.
4. Add a share button. It makes a PNG card for social media.
5. Check `robots.txt` and `sitemap.xml` for all pages.
6. Keep `README.md` at 200 lines or less, with technical detail, in ASD-STE100.
7. Split `AGENTS.md` into a short main page and detail pages.
8. Make the agent docs work for Claude Code and Codex. Add hooks for both.
9. Make icons, help and tooltips the same on all pages.

## Non-goals

- No cookie banner. No accounts. No saved scores.
- No UI framework.
- No share button on Key Garden and Song Bloom (no result to show).

## Approaches

- Page data: one list in `shared/pages.js`. A Vite plugin adds the head tags. Chosen,
  because 11 pages cannot drift apart. The other way (edit each HTML file) caused the drift we found.
- Analytics: Google Consent Mode v2 with storage denied. No banner. Chosen by the owner.
- Share: a PNG card made on a canvas. Phones use the share sheet. Desktop downloads the file.
- Home page: one markup, three CSS designs (`?design=a|b|c`). The owner picks one. Then we delete the others.
- Hooks: one Node script for both agents. A git pre-commit hook is the main gate.

## Parts

| Part | Where |
| --- | --- |
| Page list, groups, taglines | `shared/pages.js` |
| Head tags and sitemap check | `scripts/vite-head.js`, `tests/unit/pages.test.js` |
| Analytics | `shared/analytics.js` |
| Tooltips and labels | `shared/buttons.js`, `shared/tooltips.js` |
| Share card and button | `shared/share-card.js`, `shared/share.js` |
| Doc checks | `scripts/check-docs.js` |
| Hooks | `.githooks/pre-commit`, `.claude/settings.json`, `.codex/hooks.json` |
| Agent docs | `AGENTS.md`, `docs/agents/` |

## Left to the builder

The tagline texts, the card colors, and the exact CSS of the three home designs.
