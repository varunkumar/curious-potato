# Cinematic

Style: "real-time cinematic 3D, a monsoon night".

Quality: "rich, realistic detail: bevelled edges, many small props, weathered textures, contact shadows".

| Stage | Prompt words | Check on screen |
| --- | --- | --- |
| Surfaces | "detailed texture mapping on the ground, structures and props" | grey shapes become a place |
| Surfaces | "planar reflections on wet ground, blurred and broken, clear only in puddles" | lights make long streaks and puddles shine |
| Surfaces | "PBR materials with color, roughness, metalness and normal maps: brick relief, rust and scratches" | light catches bumps, and metal shines where it is clean |
| Light | "emissive lighting with bloom on signs, windows and lamps" | signs glow against a dark sky |
| Light | "volumetric light beams from the lamps on the subject" | a visible cone cuts the dark |
| Light | "volumetric light scattered in hazy air around each lamp" | each lamp has a soft ball of light in the air |
| Light | "soft shadows from one warm key light" | each object sits on the ground |
| Motion | "weight and suspension on the subject" | the subject dips and sways |
| Motion | "traffic simulation with other vehicles and creatures" | more things move around the driver |
| Motion | "particle system for falling rain" | streaks fall through the whole view |
| Motion | "splash particles and ripples where the subject touches water" | water flies and rings spread |
| Motion | "time ramping: a jump in slow motion" | time slows at the top of the jump |
| Screen | "motion blur at speed" | the surroundings streak and the subject stays sharp |
| Screen | "shallow depth of field with a tilt-shift blur" | the top and bottom of the view are soft |
| Screen | "warm late-afternoon color grade" | the light turns golden |
| Screen | "cinematic color grading with a different color for shadows and highlights" | shadows and highlights take different colors |
| Screen | "film grain that is coarser in the distance and in the shadows" | the grain differs between near and far |
| Screen | "wide cinema framing with black bars above and below" | a black bar covers the top and the bottom |

## Start set

A night scene, a low hero camera, glow, haze, soft shadows, shallow focus, black bars and a teal and orange grade.
Add planar reflections when the ground is paved. This set keeps it apart from a miniature.

## Notes

- Ask for a wet ground only on paved ground (street, stone). Soil, sand, grass and water do not need it.

- Ask for dark first. Glow and beams need a dark sky.
- Keep bloom soft, and dimmer on the subject than on the street. A strong lamp on the subject hides it.
- Do not ask only for "reflections". You get a flat mirror. Say blurred, broken and puddles.
- A true fluid simulation is too slow on a phone. Ask for splash particles and ripples.

## Surfaces, haze and grade

- PBR: ask for color, roughness, metalness and normal maps, and name what to see: brick relief, rust, scratches.
- Instancing: ask for many instanced details (windows, cables, poles, pots) with varied size, color and turn.
- Haze: ask for light that the air scatters around each lamp. A cone alone is not volumetric light.
- Grade: name the colors of the shadows and highlights, for example teal shadows and orange highlights.

## One prompt for each layer

Start from grey shapes, the camera and the action. Then send one prompt, look at the result, and send the next.

1. Procedural instancing: the repeated details.
2. PBR textures.
3. Planar reflections, on paved or still water surfaces only.
4. Emissive bloom.
5. Volumetric light and haze.
6. Color grading.
