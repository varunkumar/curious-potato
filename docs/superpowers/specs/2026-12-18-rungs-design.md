# Rungs: design

Date: 2026-12-18. Approach approved in chat. The parent design is [the site design](2026-12-14-curious-potato-design.md).

## Intent

A calm word ladder for one player. Change one letter at a time, from a start word to a target word.
Example: soft, sort, port, part, fart, farm, harm, hard. Every step is a real, common word.

## Non-goals and anti-goals

- No score, no timer, no winner, no loser. No accounts, no server.
- No obscure words. A player must not meet a word that nobody knows.
- No wording that judges the player. The end screen is neutral.

## Approaches: word list

| Approach | Trade-off |
|---|---|
| A. Filter the Marble Rain list (ENABLE, public domain) with a list of common words (chosen) | Public domain. Needs one curated list. |
| B. Add a new CC0 frequency list | Better data. Needs a download and a license check. |

## Levels

| Level | Word length | Path length (steps) |
|---|---|---|
| Easy | 3 letters | 2 to 5 |
| Medium | 4 letters | 3 to 8 |
| Hard | 5 and 6 letters | 4 to 10 |

The first puzzle is soft to hard (Medium). The level is the player's choice (an icon button on the start row).
Each level has its own daily puzzle. The level choice and the daily date seed the pick.

## Word list

- `scripts/rungs-words.js` makes `rungs/words.txt` from `marble-rain/words.txt` and `scripts/rungs-common.txt`.
- `rungs-common.txt` is the list of common words, written by hand. A word that is not in ENABLE is dropped.
- `rungs/words.txt` has one word for each line, grouped by length (3 to 6).
- A build step is not added. The output file is committed, as `marble-rain/words.txt` is.

## Behavior

- The ladder is vertical. The start word is at the top. The target is at the bottom and always shows.
- A letter that matches the target at the same place is highlighted. This applies to the target row and to each rung.
- A tap on a letter of the last rung opens a row of choices. Only letters that make a real word show.
  A tap on a choice adds a rung.
- A tap on an earlier rung goes back to it. The rungs below it disappear. Play continues from there.
- Hint: shows one word that is next on a shortest path from the last rung.
- End: when the last rung is the target, show the player's path next to one shortest path.
  Wording is neutral, for example "Your path: 9 words. A shortest path: 8 words."
- Buttons: Retry (same puzzle, from the start), Random puzzle, Daily puzzle, Level, Hint. All are icons with `aria-label`.
- Progress: `localStorage` key `rungs-v1` holds the level, the puzzle, the path and the day of the last daily.
  A failed read or write is ignored. The page works with no storage.

## Puzzles

- A puzzle is a start word and a target word. A BFS over words that differ by one letter finds the shortest path.
- Curated first puzzle: soft to hard (a fixed pair).
- Random and daily puzzles come from a seeded generator. It picks a start word, then a target at a BFS depth in the level range.
  It picks a path length from a mix, so short and long puzzles both appear.
- A unit test runs BFS for the curated puzzle, for 365 daily seeds per level and for 200 random seeds per level.
  Every puzzle must have a solution in the level range.

## Structure

- `rungs/ladder.js`: pure logic (neighbors, BFS, hint, trim, generator, seed). No DOM. Unit tests in `tests/unit/rungs.test.js`.
- `rungs/store.js`: `localStorage` read and write. Pure enough to test with a fake storage.
- `rungs/main.js`: DOM page. `rungs/help.js`: help panel text. `rungs/index.html`: page and styles.
- The page uses DOM and CSS, not a canvas. Tap targets are 48 px or more. No horizontal scroll at 320 px width.
- Sound: a soft note with `shared/sound.js` on each new rung. The mute button works as in other toys.
- With reduced motion, no rung animation.

## Site changes

`vite.config.js`, home `index.html`, `public/sitemap.xml`, `tests/e2e/site.spec.js`, `README.md`,
`docs/todo.md` and `docs/rungs-todo.md`.

## Left to the builder

The exact icons, colors, the order of rungs on a small screen and the hint animation.
