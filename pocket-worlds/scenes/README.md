# Scene contract

One file for each scene: `scenes/<id>.js`. It exports one function, `create({ THREE, paint, art, kit, sfx })`. `sfx(name)` plays a sound at the moment that the picture shows it.
`art(name)` loads `/pocket-worlds/<id>/<name>.svg` into a canvas, or null.

## Materials

Get every material from `paint.material(name, { color, map, glow, opacity, shine })`.
The styles change these materials, so never make your own. `map` is an art name. `glow` lights the material at night.
A small mesh with `glow` of 1 or more is a lamp: it gets haze, and no PBR maps. The material name selects the PBR
surface (see `surfaces.js`), so name it for what it is: `brick`, `gold`, `plaster`, `wood`, `cloth`.

## The return value

| Key | Meaning |
| --- | --- |
| `world` | Group with everything that stays |
| `rider` | Group with Spud's vehicle or gear. It faces -z. |
| `seat` | `[x, y, z]` of the middle of Spud, in rider space. Spud is about 1 unit tall. |
| `others` | Group of the extra moving things. The studio shows or hides it. |
| `props` | Group of giant household objects for the miniature style |
| `wheels` | `[[x, z]]` in rider space, where splashes start |
| `lamps` | `[[x, y, z]]` in rider space, where light beams start |
| `labels` | `[[text, x, y, z]]`, up to 4 map labels |
| `ground` | `{ y, width, length, pace, paved }` of the flat surface, or null. Only a `paved` ground can be wet. `pace`: its speed, 0 when still, 1 by default |
| `sky` | `{ day, night, dayArt, nightArt }`: hex colors and optional art names |
| `actions` | `[{ label, sound, run() }]`, up to 4 buttons. `sound`: roar, trumpet, call, whistle, cheer, hit, horn or splash |
| `views` | Optional camera overrides, `{ chase: { position, target, fov } }`, in rider space. With `first: true` the view is first person: `position` is the eye, a drag turns only the head, and the rider is hidden. Then give `first` (the camera words) in `list.js` too |
| `fog` | Optional `[start, end]` of the haze. `[28, 60]` by default. The camera sees 90 units |
| `lane` | Optional. Below 5 units high, the camera stays within this distance of the middle |
| `update({ time, dt, moved, camera, night })` | Animate. `camera` is its position in rider space. `first` is true in a first-person view. |

## Rules

- The rider can stay at the origin while the world moves (`kit.wrap`), or it can follow a path.
- `time` stands still with reduced motion. All motion comes from `time` and `moved`.
- Set `castShadow` and `receiveShadow` with `kit.mesh`.
- Keep a scene under 90,000 drawn triangles and about 250 draw calls. Use instancing for repeats.
- Art files: `width`, `height` and `viewBox` set, no scripts, no links, no `<text>`. Under 300 KB for a scene.
- Keep cameras clear: nothing between a camera and the rider.

## Quality bar

- Rich and realistic: many varied, detailed models. Use lathe, extrude, tube and rounded shapes, not only plain boxes.
- Repeat props with changes of size, color and turn. Add small life: cables, plants, cloth, clutter, people or animals.
- Draw detailed SVG art for faces, signs, ground and sky. Layer the depth: near, middle and far (see `list.js`).
- A sky picture goes all around the camera. Do not put a moon, a sun or stars in it: `../sky.js` draws them.
- A rider that drives a part (pedals, oars) needs the limbs that drive it. A vehicle on soft ground leaves a track.
- The picture is a portrait phone screen. The bottom third is under the controls. Frame each camera for this.
- With no layers on, the scene shows as grey shapes. With `textures` on, it must look finished.

## Check your work

Open `http://localhost:5173/pocket-worlds/?scene=<id>&style=cinematic&on=textures,traffic&camera=chase`.
Screenshot it with the script that the task names.

`base` is the color of the wide ground under the scene. The studio puts it at `y = -0.4`, so water does not go below it.

## Flat pictures

- A scene with `flat: true` in `list.js` also offers the flat styles. Its sheets are in `../flat/`.
- `../flat/marina.js` holds the shapes, `media.js` paints them, and `studio.js` moves the sheets.
- Marina is the only flat scene today. The flat studio imports its file directly.
