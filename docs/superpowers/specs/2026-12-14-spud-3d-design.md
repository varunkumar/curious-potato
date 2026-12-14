# Matte 3D Spud

Approved on 2026-12-14, from a throwaway test render.

## Intent

Spud is the mascot. Spud must look like a real, solid potato, and stay fast on a phone.

## Look

- A matte 3D potato: wrap light, soft shadows, warm bounce light, a soft rim. No mirror shine.
- An irregular, elongated body, taller than it is wide.
- The head turns a little toward the pointer.

## Approaches

| Approach | For | Against |
|---|---|---|
| A. Own WebGL2 shader (chosen) | No library, small download, full control of the look | Shader code is harder to edit |
| B. Three.js with a model | Common tool, used by later toys | Large download on the home page, needs a model |
| C. Shading on the flat drawing | Smallest and fastest | Does not look 3D, the head cannot turn |

## How it works

- `shared/spud-3d.js` draws Spud into its own canvas. `shared/spud.js` copies that picture into the toy.
- The shader draws again only when the pose changes. Bob and hop only move the picture.
- The picture side is at most 512 pixels.

## Fallback

The flat Spud stays. It shows when the browser has no WebGL2, the graphics chip is emulated in software, or the graphics context is lost.

## Not in scope

Gloss, reflections of an environment, and a 3D style for the other toys.
