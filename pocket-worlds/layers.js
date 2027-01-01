// The styles and their layers. `group` is the stage of a 3D picture that the layer changes.
// `phrase` goes into the prompt, `check` is what to see. The render-styles skill has the same phrases.
export const GROUPS = [
  { id: 'shapes', label: 'Shapes' }, { id: 'surfaces', label: 'Surfaces' }, { id: 'light', label: 'Light' },
  { id: 'motion', label: 'Motion' }, { id: 'screen', label: 'Screen' },
];
const layer = (group, id, label, phrase, check) => ({ group, id, label, phrase, check });
const look = (id, name, phrase, quality, layers, start) => ({ id, name, phrase, quality, layers, start });

const focus = layer('screen', 'focus', 'Blurred background', 'shallow depth of field with a tilt-shift blur', 'the top and bottom of the view are soft');
const others = (phrase) => layer('motion', 'traffic', 'Others', phrase, 'more things move around the driver');

// A flat style draws 2D sheets, not a 3D scene. Only a scene with flat sheets offers it.
const flatLook = (id, name, phrase, quality, layers, on) => ({ ...look(id, name, phrase, quality, layers, { camera: 'flat', on }), flat: true });

export const LOOKS = [
  look('cinematic', 'Cinematic', 'real-time cinematic 3D, a monsoon night', 'rich, realistic detail: bevelled edges, many small props, weathered textures, contact shadows', [
    layer('surfaces', 'textures', 'Textures', 'detailed texture mapping on the ground, structures and props', 'grey shapes become a place'),
    layer('surfaces', 'pbr', 'PBR surfaces', 'PBR materials with color, roughness, metalness and normal maps: brick relief, rust and scratches', 'light catches bumps, and metal shines where it is clean'),
    layer('surfaces', 'wet', 'Wet ground', 'planar reflections on wet ground, blurred and broken, clear only in puddles', 'lights make long streaks and puddles shine'),
    layer('light', 'glow', 'Glow', 'emissive lighting with bloom on signs, windows and lamps', 'signs glow against a dark sky'),
    layer('light', 'beams', 'Light beams', 'volumetric light beams from the lamps on the subject', 'a visible cone cuts the dark'),
    layer('light', 'haze', 'Haze', 'volumetric light scattered in hazy air around each lamp', 'each lamp has a soft ball of light in the air'),
    layer('motion', 'bounce', 'Bounce', 'weight and suspension on the subject', 'the subject dips and sways'),
    others('traffic simulation with other vehicles and creatures'),
    layer('motion', 'rain', 'Rain', 'particle system for falling rain', 'streaks fall through the whole view'),
    layer('motion', 'splashes', 'Splashes', 'splash particles and ripples where the subject touches water', 'water flies and rings spread'),
    layer('motion', 'jump', 'Slow jump', 'time ramping: a jump in slow motion', 'time slows at the top of the jump'),
    layer('screen', 'blur', 'Motion blur', 'motion blur at speed', 'the surroundings streak and the subject stays sharp'),
    layer('light', 'shadows', 'Soft shadows', 'soft shadows from one warm key light', 'each object sits on the ground'),
    layer('screen', 'focus', 'Blurred background', 'shallow depth of field with a tilt-shift blur', 'the top and bottom of the view are soft'),
    layer('screen', 'warm', 'Warm color', 'warm late-afternoon color grade', 'the light turns golden'),
    layer('screen', 'grade', 'Color grade', 'cinematic color grading with a different color for shadows and highlights', 'shadows and highlights take different colors'),
    layer('screen', 'grain', 'Film grain', 'film grain that is coarser in the distance and in the shadows', 'the grain differs between near and far'),
    layer('screen', 'bars', 'Black bars', 'wide cinema framing with black bars above and below', 'a black bar covers the top and the bottom'),
  ], { camera: 'low', on: ['textures', 'pbr', 'wet', 'glow', 'haze', 'shadows', 'focus', 'grade', 'bars'] }),
  look('miniature', 'Miniature', 'stylized toy miniature 3D, a model world on a table', 'finely modelled toy parts, seams and screws, varied colors, soft contact shadows', [
    layer('shapes', 'props', 'Giant props', 'giant household objects around the scene for scale', 'a mug and books are taller than the subject'),
    layer('surfaces', 'plastic', 'Toy plastic', 'glossy injection-moulded plastic materials', 'round highlights move over the surfaces'),
    layer('light', 'shadows', 'Soft shadows', 'soft shadows from one warm key light', 'each object sits on the ground'),
    others('other toys that move'),
    focus,
    layer('screen', 'warm', 'Warm color', 'warm late-afternoon color grade', 'the light turns golden'),
  ], { camera: 'high', on: ['props', 'plastic', 'shadows', 'focus'] }),
  look('pixel', 'Pixel', 'pixel art drawn from real-time 3D', 'dense hand-placed detail that still reads at low resolution, strong silhouettes', [
    layer('surfaces', 'colors', 'Few colors', 'a limited palette with ordered dithering', 'flat color areas with dot patterns'),
    layer('light', 'evening', 'Evening', 'evening time of day with lit windows', 'the sky darkens and windows light up'),
    others('many small moving things'),
    layer('motion', 'rain', 'Rain', 'pixel rain', 'short bright streaks fall'),
    layer('screen', 'lowres', 'Low resolution', 'render at low resolution and upscale with nearest neighbour', 'square pixels with hard edges'),
    layer('screen', 'outlines', 'Outlines', 'dark one-pixel outlines', 'each shape has a clear edge'),
    layer('screen', 'labels', 'Labels', 'map labels over places', 'small name tags stay readable'),
  ]),
  look('paper', 'Paper craft 3D', 'layered paper craft diorama', 'many stacked paper sheets, clean cut shapes, small folded details', [
    layer('surfaces', 'cutout', 'Cut paper', 'flat matte paper cut-out shapes with hard facets', 'each face is one flat sheet'),
    layer('light', 'shadows', 'Layer shadows', 'soft drop shadows between paper layers', 'sheets float above each other'),
    others('paper puppets that move'),
    layer('motion', 'rain', 'Paper rain', 'rain made of hanging paper strips', 'short pale strips fall'),
    layer('screen', 'grain', 'Paper grain', 'paper grain and fibres that differ on each sheet', 'two sheets next to each other show different grain'),
    layer('screen', 'torn', 'Torn edges', 'torn white paper edges around each shape', 'shapes get a rough pale border'),
  ]),
  look('stopmotion', 'Stop motion', 'stop motion animation with a hand-made clay set', 'hand-made sets full of small clay details, fingerprints and felt', [
    layer('shapes', 'wobble', 'Hand shaped', 'uneven hand-pressed forms that boil between frames', 'edges shift a little on each frame'),
    layer('surfaces', 'clay', 'Clay', 'matte modelling clay materials', 'no sharp highlights remain'),
    layer('light', 'shadows', 'Studio light', 'one warm studio lamp with soft shadows', 'it looks like a table set'),
    layer('motion', 'steps', '12 frames', 'animate on twos at 12 frames per second', 'motion goes in small jumps'),
    others('clay figures that move'),
    focus,
  ]),
  look('toon', 'Toon', 'cel-shaded cartoon', 'bold simple forms, clear silhouettes, a few rich accents', [
    layer('light', 'cel', 'Flat light', 'cel shading with three flat light steps', 'light changes in bands, not smoothly'),
    others('cartoon side characters that move'),
    layer('screen', 'ink', 'Ink lines', 'bold black ink outlines', 'each shape has a drawn edge'),
    layer('screen', 'bright', 'Comic color', 'saturated comic book colors', 'colors become strong'),
    layer('screen', 'dots', 'Halftone', 'halftone dot shading', 'shadows are made of dots'),
    layer('screen', 'speed', 'Speed lines', 'comic speed lines from the edges', 'white lines point at the subject'),
  ]),
  look('blueprint', 'Blueprint', 'technical blueprint of the 3D scene', 'precise construction, every part modelled and visible', [
    layer('shapes', 'wire', 'Wireframe', 'wireframe of every triangle', 'you see how each shape is built'),
    layer('shapes', 'edges', 'Edge lines', 'white edge lines on deep blue', 'outlines appear like a drawing'),
    layer('surfaces', 'xray', 'X-ray', 'see-through faces', 'hidden parts show'),
    others('other moving parts'),
    layer('screen', 'grid', 'Drafting grid', 'a drafting grid over the drawing', 'thin squares cover the view'),
    layer('screen', 'labels', 'Labels', 'map labels over places', 'small name tags stay readable'),
  ]),
  flatLook('collage', 'Paper collage', 'flat paper collage, cut and torn sheets glued in layers', 'many clean cut pieces, strong shapes, hand-made details', [
    layer('shapes', 'tape', 'Tape and stitches', 'strips of tape and small stitches that hold the pieces', 'tape holds tall pieces and a stitched line runs along the ground'),
    layer('surfaces', 'fibre', 'Paper fibre', 'paper fibre texture that differs on each sheet', 'two sheets next to each other show different fibres'),
    layer('surfaces', 'torn', 'Torn edges', 'torn white paper edges around each shape', 'shapes get a rough pale border'),
    layer('light', 'shadows', 'Layer shadows', 'soft drop shadows between paper layers', 'sheets float above each other'),
    layer('light', 'evening', 'Evening', 'evening time of day with lit windows', 'the sky darkens and windows light up'),
    others('paper puppets that move'),
  ], ['tape', 'fibre', 'torn', 'shadows', 'traffic']),
  flatLook('watercolor', 'Watercolor', 'hand-painted watercolor picture in flat layers', 'soft washes, light paper showing through, loose edges', [
    layer('surfaces', 'paper', 'Cold press paper', 'cold press watercolor paper with a visible tooth', 'a fine grain shows in every wash'),
    layer('surfaces', 'pigment', 'Pigment edges', 'pigment that gathers in a darker line at the edge of each wash', 'each shape has a deeper rim'),
    layer('surfaces', 'bleed', 'Bleeding color', 'wet colors that bleed past their edges', 'soft color spreads outside the shapes'),
    layer('light', 'evening', 'Evening', 'evening time of day with lit windows', 'the sky darkens and windows light up'),
    others('painted figures that move'),
  ], ['paper', 'pigment', 'bleed', 'traffic']),
];
