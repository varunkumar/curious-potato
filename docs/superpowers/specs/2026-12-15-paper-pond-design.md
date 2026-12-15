# Paper Pond: design

Date: 2026-12-15. Step 2 of the first design. The user chose the idea and the approach in chat.
The builder makes the choices that this doc leaves open. Review them in the PR.

## Intent
A calm toy. The user calms the water and watches. A touch makes ripples.
Ripples push paper boats. A boat that reaches a lily makes a soft note.
The pond slowly plays a tune that the user shapes with ripples.

## Goals
- Calm and slow. The user feels quiet, and wants to watch.
- Ripples that look soft and real, and that fade slowly.
- Boats that look like folded paper.
- Smooth on a phone.

## Non-goals and anti-goals
- No score, goal, timer or win or lose state.
- No menu, and no way to add or remove boats or lilies.
- No loud, sharp or fast sound.
- Failure: a pond that is busy, that stutters on a phone, or that needs an explanation.

## Approaches

| Approach | Trade-off | Result |
| --- | --- | --- |
| A. Three.js, with a GPU ripple simulation | Real paper and light. About 120 KB more on this page only. Yarn Planet can share it. | Selected |
| B. Own WebGL2, as in Marble Rain | No new dependency. More code to write and test. Nothing shared with Yarn Planet. | Rejected |
| C. Canvas 2D only | Works everywhere and is the lightest. The pond looks flat. | Fallback only |

## Behaviour
- The pond fills the screen. It has 3 paper boats and 5 lilies, in fixed start places.
- Spud rides in one boat. The other 2 boats are empty. Spud sits with his back to you. He turns round for a short time when you touch the water.
- A tap makes a drop and a ring that spreads.
- A drag makes a long, soft wake. A slow drag makes a gentle wake. A fast drag makes a stronger one.
- Ripples push boats. A boat also turns by itself, a little, and drifts slowly.
- A boat bounces softly off the edge of the pond.
- A lily is closed at rest. A ripple that reaches it opens it. It closes again when the water is still.
- A boat that comes to a lily makes a soft note and a small ring, once. A boat that rests on the lily makes no more. It must leave and come back.
- Each lily has one note from a calm scale. The notes sound good in any order.
- A tap makes a soft water drop with a low tone. It never hurts the ear.
- Left alone, the pond goes quiet and still. A touch wakes it.
- The pond starts with a small ripple, so that it moves with no action.
- With reduced motion, the boats and the lilies do not move by themselves.
  Ripples still answer a touch, and they fade fast.
- A resize keeps the boats and lilies at the same relative places.
- The mute button is the shared button. The other buttons are help and the sun button.
- The sun button switches the sky between sunrise and sunset at once. A visit starts with a random sky.
  `?sun=rise` or `?sun=set` sets the first sky.
- The 3D view looks across the pond with a low camera. The horizon, the sky and the sun are in view.
  All the water on the screen, from the horizon down, answers a touch. The boats and lilies stay in the near part.
  Reeds, lily pads and buds stand all over the water, and the far ones are a little larger to stay in view.
- A touch on the sky makes no ripple. A touch on the water makes a ripple at that point.
- The flat view looks straight down at the whole screen. It has the same sky colors for the water.

## How it works
- `paper-pond/index.html` and `paper-pond/main.js` are the page and the loop.
- `paper-pond/pond.js` is pure logic with no DOM: the height grid, the drops, the boat motion
  and the lily state. Unit tests use it.
- `paper-pond/scene.js` is the only code that loads Three.js. It draws the water, boats and lilies.
- The ripple simulation is a height grid. The scene updates it on the GPU. `pond.js` has a CPU copy
  with the same rules, so boats read the height and slope in code that tests can check.
- Boats get a push from the slope of the water at their place, and they slow down in the water.
- `paper-pond/flat.js` is the Canvas 2D fallback. It draws rings, flat boats and flat lilies.
- `paper-pond/sound.js` makes the drop and the lily notes with the shared sound code.
- `paper-pond/help.js` is the help panel text.
- Only this page loads Three.js. The home page and the other toys do not.

## Fallback
- No WebGL2: the page uses `flat.js` from the start.
- A lost context: the page switches to `flat.js` at once. It tries WebGL2 again when the browser
  restores the context.

## Limits
- At most 24 ripples at one time. The oldest fades first.
- The height grid lies on the screen: 72 columns on a phone and 128 on a desktop, with 1.5 rows for each column.
  In the 3D view, each row has its own wave speed and drop size, so ripples are flat and slow far away.
- The page lowers the pixel ratio when the frame time is high.

## Tests
- Unit: drops, fade, boat push, bounce, lily open and close, and note choice.
- Unit: the CPU grid and the rules stay stable (no growth without a touch).
- E2E: the page loads, a tap makes a ripple, the fallback works without WebGL2,
  and help opens.

## Left to the builder
Colors, the scale, boat and lily shapes, the exact drop sound, Spud's seat in the boat,
the grid sizes and the home page card.
