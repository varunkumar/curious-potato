# Flat scenes

A flat scene is a side view made of sheets at different depths. One layout serves all flat styles.
The file `scenes/<id>.js` has the layout for the scene `<id>` of `../scenes/list.js`.
`scenes/marina.js` is the example. `../../tests/unit/flat.test.js` checks each file.

## Units

- A picture is 900 high. `PATH` (760) is the line that the ride stands on.
- The picture repeats each `TILE` (1600) across. A file can give a longer `tile`.
- A screen shows 400 to 2000 units across. A phone shows the narrow view, near x = 0.46 of the width.
- The top 150 units are behind the title and buttons. Below 820 is behind the controls on a phone.

## Default export

| Key | What it is |
| --- | --- |
| `sky` | `{ day: [top, low], evening: [top, low] }`, hex colours |
| `orb` | `{ day, evening }` for the sun and moon. Leave it out indoors. |
| `ground` | The colour below the picture |
| `sheets` | 6 or more, from far to near: `{ id, depth, shapes }` |
| `puppets` | Figures that walk: `{ on, x, walk, shapes }`, drawn around x = 0 |
| `ride` | What Spud rides, see below |
| `actions` | 2 or more: `{ label, sound, effect }` |
| `tile`, `pace` | Optional. `pace` scales the speed of travel. 0 holds the view still. |

A sheet has a `depth`: how fast it moves. The sheet `path` is 1. The sky is near 0. A front sheet is over 1.
Spud is drawn after the sheet `path`. Sheets after it cover Spud, so keep them low.
A sheet can also have `stitches` (a y for a dashed line) or `wave: true` (it rocks).

## Shapes

A shape is `{ color, points }`, with `lit: true` for a window or lamp that stays bright in the evening.
Colours are `#rrggbb`. Make shapes with `kit.js`: `cut`, `box`, `oval`, `ring`, `strip`, `band`,
`cloud`, `building`, `palm`, `person`.
`nature.js` has animals, trees, rocks and soft curves. A scene file does not import from another scene file. Use `random(seed)`, never `Math.random`.

- A shape has one colour and no holes. The order is the paint order.
- Shapes thinner than 6 units are lost. Keep lines thick.
- A shape can go past the tile edge by a little. `band` handles the join for land and water.
- Keep a file below about 900 shapes.

## Ride

`ride = { w, h, anchor, ground, track, holes, paint(cut, frame) }`.

- `w`, `h`: the box. `anchor`: its middle x. `ground`: the y that stands on `PATH`.
- `holes`: `[x, y, r]` circles that stay open, for wheels. `track`: x where a ground mark ends.
- `paint` calls `cut(color, points, more)`. Use `{ clean: true }` on thin parts.
- `frame` gives `spin` (turns the wheels), `clock` (seconds), `blink`, `eyeX`, `eyeY`.
- Draw Spud with `head(cut, x, y, scale, frame)` from `spud.js`. The head is about 100 by 130.
- `wheel(cut, x, y, r, spin)` draws a spoked wheel. Give it a hole of about `r * 0.86`.
- `cycle.js` is the example of a ride.

## Actions

`sound` is a method of `../sound.js`. The effect is one of these:

| `type` | Keys | What happens |
| --- | --- | --- |
| `surge` | `sheet`, `by` | That sheet rises and falls |
| `ring` | `at: [x, y]` in the ride box | Sound arcs |
| `rise` | `colors`, `count`, `size: [rx, ry]`, `from` | Pieces rise from `PATH - from` |
| `fall` | `colors`, `count`, `size`, `from` | Pieces fall from y = `from` |
| `cross` | `shapes` around (0, 0), `y`, `speed` | A thing crosses the view once |
| `hop` | `by` | Spud and the ride jump |

## Traps

- Sheets are cut at x = 0 and x = `tile`. Keep large objects inside.
- `lit` shapes are painted last in the evening. Do not put a shape in front of them.
- Indoors, build the wall in parts around the windows, and start it at y = -500.
- At `pace` 0, Spud's x changes with the screen width. Put things that line up with him in the ride.
- On a phone, about 300 units show to the right of Spud.
- On a long tile, put the places that change on sheets of depth 1. Other sheets drift.
- For a boat, a water sheet with a depth just over 1 covers the hull.
- For a solid wheel, leave out `holes`.
- A far landmark needs a depth near 0.01 and x near 425 to show on both screens.

- The ride is painted in each frame. Check that it stays at 60 frames per second.

## Judge

Take screenshots of both styles, in day and evening, at 1000 by 700 and 390 by 700.
The scene must be recognized with no label. The rich content is at the middle depths, between y = 300 and 750.
Spud must be clear against what is behind him.
