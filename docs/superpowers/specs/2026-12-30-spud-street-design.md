# Spud Street and the render-styles skill: design

Date: 2026-12-30. Status: approved.

## Intent

The owner wants to learn the common rendering styles and how to prompt for each one.
The owner wants to make such art from later AI sessions, for this site and for PixdeX.

## Goals

- A toy, **Spud Street** (`/spud-street/`), that shows one street in three looks.
- Each layer switch shows what one prompt word changes.
- Camera angles that change separately from the look.
- A prompt that the toy writes from the current choices.
- A skill, `render-styles`, that any AI session can use.

## Non-goals

- Not a game: no score, no steering, no levels.
- No copy of the characters, cars, map or art of the source videos.
- No real map data and no map tiles.
- No change to PixdeX in this work.

The work fails if the three looks seem almost the same, or if a switch changes nothing that a person can see.

## Approaches

| Option | Trade-off |
| --- | --- |
| A. One street, three looks (**picked**) | Shows what changes between styles. One street must suit all three. |
| B. Three separate scenes | Each suits its style better. About three times the scene work. |
| C. Cinematic only | Smallest. Teaches one style. |

For art, code for all parts was possible. The owner relaxed that rule.
The picked mix: Spud and cart in code, surfaces from generated images, layers in code.
Generated sprites of Spud were rejected: one set for each angle and look, and a shape that can drift.

## Rule change

New rule for `AGENTS.md`, `docs/agents/code-rules.md` and `README.md`:
"Make art in code, or use generated images that are original. Make all sound in code."
Names and art stay original.

## The toy

Spud drives a small auto rickshaw of our own design along a short street that repeats. Spud does not walk.
The street is an Indian city in the monsoon, as in the first video: balconies, awnings, neon signs and light strings.
The sign text is our own.

```
[ Cinematic ] [ Miniature ] [ Pixel ]     <- look
+----------------------------------+
|        the street, live          |
+----------------------------------+
(Chase)(Side)(Low)(Top)(Iso)(Orbit)       <- camera
(Rain)(Glow)(Wet road) ...                <- layers of this look
[copy prompt]
```

With all layers off, the street is plain grey boxes. That is the start state.

| Look | Layers |
| --- | --- |
| Cinematic | Bounce, Textures, Traffic, Glow, Rain, Wet road, Light beams, Splashes, Motion blur, Jump |
| Miniature | Toy plastic, Soft shadows, Blurred background, Giant props, Warm color |
| Pixel | Low resolution, Few colors, Outlines, Traffic, Evening, Rain, Labels |

- **Splashes** use particles and ripples. A true fluid simulation is too slow on a phone. The skill says this.
- **Jump** is a slow-motion jump (time ramping).
- **Isometric** removes perspective. The other angles keep it.
- A new look starts with its layers off. The camera choice stays.
- Labels are short text, one or two words. This is an exception to "very little text".
- **Copy prompt** puts the text on the clipboard and shows it. It names the look, the camera, the layers and the checks.
- Share makes the usual picture card. Help, Home and Mute work as in the other toys.
- Sound: a soft motor and rain, made in code.
- With reduced motion, the street stops and orbit does not turn.

## Spud

`shared/spud-3d.js` gets inputs for view direction, tilt, light color, edge light and floor shadow.
The defaults give the same picture as today, so other toys do not change.
The street draws Spud as a flat picture that faces the camera, redrawn when the angle changes.
The main risk is that Spud looks pasted on. **Test Spud alone in the cart first**, at all angles and in all looks.
If it fails, build a mesh Spud for the street and tell the owner before that work.

## Images

- Road, three building fronts, four sign backgrounds, a day sky, a night sky and a room backdrop.
- One Opus subagent writes them as SVG files. SVG is vector art, so it gives no photo detail.
- Code draws the sign text. Generated text is often wrong.
- Each image has a plain color fallback, so the toy works before the images arrive.
- Files go in `public/spud-street/`. Total limit: 1.5 MB. They load only when a layer needs them.

## Limits

- At least 30 frames per second on the owner's phone with all cinematic layers on.
- Server cost: none. The site serves static files.
- No WebGL2 or a lost context: a flat picture with flat Spud. Copy prompt still works.

## The skill

Source in `skills/render-styles/` in this repo, with a link from `~/.claude/skills/render-styles`.

| File | Content |
| --- | --- |
| `SKILL.md` | How to pick a style, the prompt shape, how to check the result |
| `references/techniques.md` | Short overview: flat 2D, 2.5D isometric, mesh 3D, low poly, voxel, cel shading, ray marching, particles, pre-rendered tiles, splats |
| `references/cinematic.md`, `miniature.md`, `pixel.md` | Each layer: prompt words, what to check, phone cost, when not to use |
| `references/camera.md` | The six angles, field of view, depth of field, camera shake |
| `references/images.md` | Image prompts for this toy (SVG and bitmap), and how to write new ones |

Prompt shape: subject, look, camera, layers, limits (device, speed, libraries), checks.
The skill also notes how a painted tile map works, and where each style could fit PixdeX.

## One home for prompt words

The toy keeps its labels and prompt phrases in `spud-street/layers.js`.
A unit test checks that the skill contains each phrase.

## Tests

- Unit: the prompt builder, the layer lists, the camera positions, the phrase check.
- Browser: the shared button checks, each switch, copy prompt, no WebGL2.
- By eye: screenshots of each layer off and on. Spud in other toys before and after the change.

## Left to the builder

File split, the street layout, colors, sign text, sounds and the home page group.
