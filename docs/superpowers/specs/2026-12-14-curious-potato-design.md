# Curious Potato: design

Date: 2026-12-14. Approach and toy list approved in chat.

## Intent
Colorful, touchable browser toys at https://curious-potato.varunkumar.dev.
A mascot, Spud, connects all toys.
The inspiration is small interactive toys on the web. All art, code, sound and names here are original.

## Goals
- Each toy is fun with one simple touch action, on phone and desktop.
- Soft motion, bright color and sound.
- Each toy loads only its own code.

## Non-goals and anti-goals
- No accounts, backend, scores or menus in a toy.
- No text instructions in a toy.
- Failure: a toy that stutters on a phone, or that needs an explanation.

## Approaches
| Approach | Trade-off |
|---|---|
| A. Vite, one page for each toy (chosen) | Shared code and separate bundles. Needs a build step. |
| B. Plain files, no build | Simple, but shared code and libraries are harder to manage. |
| C. One React app | Smooth navigation, but more code and toys can affect each other. |

## Structure
- Plain JavaScript (ES modules), HTML and CSS. No React.
- `index.html`: home page that lists the toys.
- `<toy-slug>/index.html`: one page for each toy, for example `/jelly-choir/`.
- Shared folder: Spud, colors, sound, touch input, home and mute buttons.
- `robots.txt` (RFC 9309, with a `Sitemap:` line) and `sitemap.xml` at the root.
- Host: Cloudflare Workers static assets, deployed with Wrangler.

## Common rules
- Full screen.
- Sound starts after the first tap. A mute button is always available.
- All sound is made in code (Web Audio).
- A home button. A reset button where it helps.

## Spud
A round, warm brown potato with big eyes and one small leaf on top.
It blinks, looks at the pointer and reacts to the user.

## Toys
| Toy | User action | Result | Spud | Draws with |
|---|---|---|---|---|
| Jelly Choir | Poke or drag 7 jelly blobs | Blobs wobble, open their mouths and each sings one note | Conducts, bounces to the notes | Canvas 2D |
| Marble Rain | Draw lines | Marbles fall, roll on the lines, ring on each hit | Drops marbles from a cloud | Canvas 2D and WebGL2 |
| Paper Pond | Tap or swipe water | Ripples push paper boats, lilies open | Rides in a boat | Three.js (WebGL) |
| Yarn Planet | Swipe to spin a ball | Colored thread wraps and makes patterns | Is the ball under the yarn | Three.js (WebGL) |
| Lantern Breath | Hold, then release | Lantern fills, glows and floats at a calm breathing pace | Holds the string | Canvas 2D |
| Gear Garden | Drag gears onto pegs | Connected gears turn, flowers bloom, soft clicks | Turns the first crank | Canvas 2D |
| Stride Trail | Add steps | A path grows trees and landmarks | Walks the path | Separate design |
| [Key Garden](2026-12-15-key-garden-design.md) | Play 61 keys | Record a loop | Spud moves with the notes | 3D |
| Song Split (working name) | Give it a song | The notes of the song, split out | To design | To design |

## Order
1. Base site, Spud and Jelly Choir.
2. Marble Rain and Paper Pond.
3. Yarn Planet, Lantern Breath and Gear Garden.
4. Stride Trail, after its own design (source of step data is open).
5. Keyboard and Song Split, each after its own design. Added 2026-12-15. Order open.

The first plan covers step 1 only.

## Left to the builder
Colors, note scale, blob physics, exact Spud drawing and home page layout.
