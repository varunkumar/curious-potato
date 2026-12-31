# Images for a scene

Use images for surfaces that code draws badly: building fronts, signs, sky, a backdrop.
Keep moving subjects and effects in code.

## Two kinds

| Kind | Make it with | Good for |
| --- | --- | --- |
| SVG (vector) | A strong text model writes the file | Flat fronts, signs, skies. Small files. |
| Bitmap | An image model | Photo detail and painted art |

## Prompt parts

1. What it is and its use: "a texture for the front of a three floor shop house".
2. View: "straight front view, no perspective".
3. Light: "no baked shadows, flat light". The scene lights it.
4. Style and palette, the same words for every image in one set.
5. Size and shape: "512 by 768", "repeats left to right".
6. Exclusions: "no people, no text, no logos".

Draw sign text in code. Generated text is often wrong.

## An example set: a street

Shared style: "flat stylized illustration, warm colors, Indian city street, original design, no text, no logos".

A sky must turn with the camera. Put its picture on a dome around the scene, not flat on the screen.
Draw the moon, sun and stars in code, at fixed places, so that they keep their shape.
Keep the moon dimmer than the bloom limit, or the glow hides its edge.

| File | Size | Content |
| --- | --- | --- |
| `front-1.svg`, `front-2.svg`, `front-3.svg` | 512x768 | Three shop houses: shutter or open shop below, windows and balconies above, pipes, awning |
| `sign-1.svg` to `sign-4.svg` | 512x160 | Painted or neon sign boards with a border, empty middle for text |
| `sky-day.svg` | 1024x512 | Pale monsoon day sky with clouds and a far skyline, repeats left to right |
| `sky-night.svg` | 1024x512 | Deep blue night sky with far lit windows, repeats left to right |
| `room.svg` | 1024x512 | A soft, warm living room seen from a low table, out of focus |

Rules for SVG files: set `width` and `height`, no scripts, no external links, no `<text>`.
