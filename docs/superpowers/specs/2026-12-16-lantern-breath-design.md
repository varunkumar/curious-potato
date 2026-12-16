# Lantern Breath: design

Date: 2026-12-16. Approach approved in chat.

## Intent

A toy that helps a person slow down. Hold, then release. A lantern fills, glows and floats.
Spud holds the string. The parent design is [the site design](2026-12-14-curious-potato-design.md).

## Non-goals and anti-goals

- No score, count, timer or text on the screen.
- A wrong rhythm has no penalty.

## Approaches: who sets the pace

| Approach | Trade-off |
|---|---|
| A. The lantern guides, the person can ignore it (chosen) | Helps without force. Needs a guide ring. |
| B. The person sets the pace | Simplest, but nothing helps a person slow down. |
| C. The lantern sets the pace | Very calm, but the toy seems to ignore the finger. |

## Behavior

- A hold fills the lantern in 4 s. A release empties it in 6 s.
- A faint ring grows for 4 s and shrinks for 6 s. It starts at the first hold.
  It stops after 20 s with no touch, so nothing guides an idle screen.
- Breaths with the ring make the light warmer and the lantern higher.
- A soft tone follows the fill. A bell rings when the lantern is full.
- With reduced motion, the lantern, the stars and the flame do not move by themselves.

## Structure

- Canvas 2D. `lantern-breath/breath.js` is pure logic with unit tests.
- `shared/sound.js` has `drone()`, a tone with no fixed end.

## Phone limit

A phone starts sound only when the finger lifts. The first hold on a phone has no tone.
