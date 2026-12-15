# Yarn Planet: design

Date: 2026-12-15. Approach and first pattern set approved in chat.

## Intent
Yarn Planet is a crochet toy. The player swipes and a small crochet object (amigurumi) grows in 3D, stitch by stitch, in real time.
The camera is close, so the player sees each stitch.
Spud is the ball inside the first round, so Spud is the stuffing of every object.
Why: crochet is calm and tactile. The toy gives the pleasure of the work with no skill needed.

## Goals
- One swipe action is fun on phone and desktop. A swipe spins the work. Each full turn adds one round of stitches.
- Close-up 3D that looks like real yarn, with a visible bump for each stitch.
- Every finished object looks cute and is recognizable.
- A new object needs only new pattern data, no new code.

## Non-goals
- No free shaping. The toy owns the shape.
- No saved work, accounts or scores (see `AGENTS.md`).
- No real crochet teaching. No stitch names in the toy.

## Anti-goals
- Lumpy or unrecognizable results.
- Stutter on a phone.
- A toy that needs written instructions.

## How it plays
1. The player picks an object with icon buttons (each has an `aria-label`).
2. A faint outline shows the target shape. Spud sits at the center as the first round.
3. Each swipe turn spins the work. Each full turn lays one ring of stitches.
   A faster swipe lays stitches faster. A hook moves to each new stitch.
4. Rings widen, then narrow, like real amigurumi. Spud is closed in at the end.
5. Parts have colors and join at set places (leaf, ears, arms, cap).
6. The finished object sways, like a hanging keychain. The player can start a new one.
7. Help text is only in the help panel (`yarn-planet/help.js`).

## First pattern set
Nine objects, all common amigurumi. Names and art are original.

| Object | Parts |
| --- | --- |
| Strawberry | Red body, green leaf, seed dots |
| Mushroom | Cream stem, red cap with dots |
| Carrot | Orange cone, green tops |
| Cupcake | Cup, cream frosting, small cherry |
| Pumpkin | Orange body, green stem |
| Bunny | Body, head, two ears, tail |
| Doll | Body, head, two arms, hair, small dress |
| Keychain ball | Ball, loop and ring on top |
| Heart | Two round lobes and a pointed tip, joined |

Each object is a body of revolution, plus small parts with their own rounds.
A shape that is not round is made from parts. The heart is two lobes and one tip that join, as the bunny ears do.

## Pattern data
A pattern is plain data with no DOM, so unit tests can use it.
- A list of parts. Each part has a color, a list of rounds, and an attach point on its parent.
- A round has a stitch count and a radius and height. The shape comes from the count and radius.
- Stitch counts change by small steps from round to round, as in real patterns.

## Approaches
| Approach | Trade-off |
| --- | --- |
| A. One instanced mesh for each stitch (chosen) | Real bumps and edges, close-up look. Needs about 250 to 1500 instances for each object. Light for a phone. |
| B. Smooth surface with a yarn shader | Cheapest. Edge is smooth, so it fails the close-up goal. |
| C. Smooth core with stitches on the visible side | Saves time on big objects. Adds code, and gaps show when the work spins. |

Chosen: A. The player picked guided shape over free shape.

Renderer: Three.js on WebGL2, not WebGPU. The scene is light (under 1500 instances), WebGPU is not on every phone, and it needs a WebGL2 fallback anyway. Revisit if a toy needs compute.

## Build rules
- Three.js (WebGL2), like Paper Pond. Reuse `shared/` (Spud, sound, input, canvas, buttons, help, colors).
- Pattern logic is pure and lives apart from rendering.
- Yarn texture and normal detail are made in code.
- Sound is made in code: a soft click for each stitch, a small tune at the end.
- A no WebGL2 fallback and a lost context handler are required.
- Reduced motion stops the idle sway and the hook idle motion.
- Touch and mouse input. Keep each object under about 1500 instances.
- The page needs `robots.txt` and sitemap entries as the other toys do.
- Add `docs/yarn-planet-todo.md` and a row in `docs/todo.md`.

## Left to the builder
Colors, stitch shape, hook look, exact round counts for each pattern, camera follow, sounds and Spud drawing.
