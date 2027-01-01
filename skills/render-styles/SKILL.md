---
name: render-styles
description: Use when asking for, designing or building a visual scene, game, toy, map or animated view (2D, 2.5D or 3D), or when a request says "cinematic", "make it look better", "realistic", "3D", "pixel art", "isometric", "voxel", "logo", "paper art", "stop motion" or "like this reference"
---

# Render styles

A picture is five separate choices. A prompt that names all five works for any scene.

| Choice | Question | Changes between projects |
| --- | --- | --- |
| Scene | What is there, and what happens? | always |
| Style | How is it all drawn? | sometimes |
| Camera | From where do you look? | sometimes |
| Layers | Which effects, at which stage? | per style |
| Motion | How do things move? | per scene |

Stages of one frame: **Shapes, Surfaces, Light, Camera, Screen**. Motion changes the shapes before each frame.
A style is a recipe that uses a set of layers. "Cinematic" alone names nothing that a person can check.

## The prompt recipe

Fill the Scene block for your project. Copy the other blocks from the reference of the style.

```
# Scene (replace this block for another scene)
Subject: <who or what>
Action: <what it does, on a loop or on a tap>
Near: <3 to 5 things close to the camera>
Middle: <the main structures>
Far: <the backdrop and sky>

# Style
<style words>
Quality: <quality words>

# Camera
<one angle, and the lens if it matters>

# Layers, in build order
Shapes: ...
Surfaces: ...
Light: ...
Screen: ...

# Motion
...

# How to build
- Make all 3D models and art yourself. Draw textures and skies as art files.
- Build grey shapes, the camera and the action first. Then add one layer at a time.
- Give each layer a switch. Take a screenshot with it off and on.
- Device, frames per second, libraries, fallback.

# Checks
- For each layer, what a person sees with it on.
```

Three rules make the parts fit together:

1. Only the Scene block names things. Style, camera and layer words say "the subject", not "the car".
2. Near, middle and far must all have content. Depth of field, fog, paper sheets and parallax need them.
3. The action must suit the camera. A chase camera needs forward motion. A side camera needs things to pass.

## Styles

| The person wants | Read |
| --- | --- |
| Mood, weather, a film look | [cinematic](references/cinematic.md) |
| A friendly toy world | [miniature](references/miniature.md) |
| A retro look, a tiny city | [pixel](references/pixel.md) |
| A cube-built world, object or logo | [isometric voxel](references/voxel.md) |
| A craft diorama, a story book | [paper art](references/paper.md) |
| A flat layered paper picture | [paper collage](references/collage.md) |
| A soft hand-painted picture | [watercolor](references/watercolor.md) |
| A hand-made animated set | [stop motion](references/stopmotion.md) |
| A comic or cartoon | [toon](references/toon.md) |
| To show how it is built | [blueprint](references/blueprint.md) |
| A real map, or another technique | [techniques](references/techniques.md) |

Then pick the view in [camera](references/camera.md). For pictures, read [images](references/images.md).
Before you build a large scene, read [building](references/building.md).

## Get rich results

- Ask the model to make the art and the 3D models itself, and give it the quality words.
- Ask for many varied objects at the near, middle and far depths, and for small life (people, animals, cloth, cables).
- For a large job, give one strong model one scene each, with a shared contract.
- Judge with screenshots, not with the code.

## A live example

Pocket Worlds, `https://curious-potato.varunkumar.dev/pocket-worlds/`. It shows twelve scenes with switches.
Its "Copy prompt" button writes this recipe, and it takes your own Scene block.

## Where a style fits

| Project | Fit |
| --- | --- |
| curious-potato | Three.js toys. Miniature, paper and stop motion fit the mascot. |
| PixdeX photo map | MapLibre: tilt, raised buildings, time-of-day colors. Keep photos readable. |
| PixdeX shows | Cinematic layers on photos: depth of field, light beams, particles. |

Do not copy the characters, art, maps or music of another person's work. Name the technique, not the work.
