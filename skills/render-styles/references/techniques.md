# Common rendering techniques

| Technique | What it is | Say this | Cost and risk |
| --- | --- | --- | --- |
| Flat 2D | Shapes and sprites on a canvas | "flat vector 2D", "parallax layers" | Low. No free camera. |
| 2.5D isometric | A fixed tilted view of tiles or boxes | "isometric, orthographic" | Low to medium. One view only. |
| Mesh 3D (rasterized) | Triangles with materials and lights | "real-time 3D with Three.js, PBR materials" | Medium. Lights and shadows cost most. |
| Low poly | Few faces, flat colors | "low-poly, flat shaded" | Low. |
| Voxel | A world of small cubes | "voxel art, instanced cubes" | Medium. Use instancing. |
| Cel shading | Hard light steps and ink lines | "toon shading with outlines" | Low to medium. |
| Ray marching (SDF) | A shader computes shapes for each pixel | "ray-marched signed distance fields" | High for each pixel. Good for one soft shape. |
| Particles | Many small sprites with simple motion | "GPU particle system" | Grows with screen area that they cover. |
| Pre-rendered tiles | Pictures made before, shown like a map | "pre-rendered isometric tile pyramid" | Low on the device. High to make. |
| Point cloud or Gaussian splats | A captured real scene as points | "Gaussian splatting viewer" | Large downloads. Needs a capture. |

## Effects that sit on top

Post effects change the finished picture: bloom, depth of field, motion blur, color grade, pixelation.
Each one reads the whole screen, so each one costs about the same for a small or a busy scene.

## How a painted tile map works

1. Cut the map into a grid of squares for each zoom level.
2. For each square, draw a simple guide picture from map data (roads, building shapes, parks).
3. Make the final square from the guide, by code or with an image model.
4. Check that neighbour squares meet. Keep one palette and one view angle.
5. Serve the squares with a map library. Draw cars, rain and labels live on top.

Map data has a license. OpenStreetMap needs credit.

## Map views (MapLibre)

For a feature on a real map, ask for map style changes, not for a new scene.

| Say this | Check on screen |
| --- | --- |
| "tilt the map to 45 degrees pitch" | streets recede into the distance |
| "raised 3D buildings (fill-extrusion layer)" | buildings stand where the data has heights |
| "time-of-day colors in the map style" | land, water and roads change together |
| "fog at the horizon (sky layer)" | the far edge fades, near labels stay sharp |
| "glow under the photo pins only" | each pin stays readable on a dark map |

Keep user content readable first. Do not send private places to a public map or image service.
