// The scenes. Each one is a Scene block for the prompt. `others` names the Motion layer that adds more things.
// `grade` is the color of the shadows and of the highlights.
const GRADES = {
  street: { shadow: [0.82, 0.98, 1.16], light: [1.14, 1.0, 0.86] },
  track: { shadow: [0.94, 0.96, 1.08], light: [1.08, 1.03, 0.94] },
  backwater: { shadow: [0.86, 1.04, 1.02], light: [1.1, 1.04, 0.88] },
  hill: { shadow: [0.86, 0.96, 1.14], light: [1.08, 1.03, 0.92] },
  market: { shadow: [0.9, 0.88, 1.18], light: [1.18, 0.98, 0.8] },
  train: { shadow: [0.9, 0.98, 1.1], light: [1.12, 1.02, 0.86] },
  safari: { shadow: [0.92, 1.02, 0.94], light: [1.08, 1.02, 0.9] },
  temple: { shadow: [0.98, 0.9, 1.08], light: [1.14, 1.02, 0.82] },
  marina: { shadow: [0.86, 0.96, 1.14], light: [1.16, 0.99, 0.84] },
  entry: { shadow: [0.82, 0.96, 1.12], light: [1.2, 0.98, 0.76] },
  cricket: { shadow: [0.94, 0.98, 1.06], light: [1.1, 1.03, 0.9] },
  chepauk: { shadow: [0.9, 0.95, 1.12], light: [1.12, 1.05, 0.82] },
};
const scene = (id, name, others, audio, text) => ({ id, name, others, audio, grade: GRADES[id], ...text });

export const SCENES = [
  scene('street', 'Street', 'Traffic', 'engine', {
    subject: 'a small potato driver in an auto rickshaw', action: 'drives along the street',
    near: 'road, kerbs, lamp posts, parked scooters and stalls', middle: 'shop houses with balconies, awnings and signs', far: 'rooftops, water tanks, cables and a cloudy skyline' }),
  scene('track', 'Toy track', 'Other cars', 'engine', {
    subject: 'a small potato driver in a toy car', action: 'races on a looping track with climbs, drops and a full loop',
    near: 'the glossy track, its supports, books and toy blocks', middle: 'furniture that is much taller than the car', far: 'walls, a bright window and shelves' }),
  scene('backwater', 'Backwater', 'Other boats', 'water', {
    subject: 'a small potato boatman in a wooden canoe', action: 'rows along a calm canal',
    near: 'water, lilies, reeds and stone steps', middle: 'coconut palms, tiled huts, a houseboat and a footbridge', far: 'paddy fields, low hills and a soft sky' }),
  scene('hill', 'Hill road', 'Traffic', 'engine', {
    subject: 'a small potato rider on a scooter', action: 'climbs a winding mountain road',
    near: 'the road, stone parapets, milestones and ferns', middle: 'tea gardens in rows, tall trees and a small shrine', far: 'layers of blue hills in mist' }),
  scene('market', 'Night market', 'Shoppers', 'crowd', {
    subject: 'a small potato vendor with a food cart', action: 'pushes the cart through a market lane',
    near: 'cobbles, crates, baskets of produce and steam', middle: 'stalls with striped cloth roofs, lanterns and goods', far: 'old buildings with lit windows under a dark sky' }),
  scene('train', 'Train', 'Birds and cattle', 'train', {
    subject: 'a small potato engine driver in a little steam engine', action: 'runs across open country and over a bridge',
    near: 'rails, sleepers, gravel and telegraph poles', middle: 'fields, a village, trees and a river', far: 'mountains and a wide sky with clouds' }),
  scene('safari', 'Safari', 'Animals', 'water', {
    subject: 'a small potato ranger in an open safari jeep', action: 'drives a forest track and stops to watch animals',
    near: 'the dirt track, tall grass, rocks and fallen logs', middle: 'elephants, deer, a tiger, peacocks and monkeys among forest trees and a waterhole', far: 'misty forest hills and a warm sky' }),
  scene('temple', 'Temple street', 'Devotees', 'crowd', {
    subject: 'a small potato pilgrim in a white veshti with a pooja plate', action: 'walks past temple shops toward a tall temple tower',
    near: 'stone paving, white kolam patterns, flower and lamp stalls', middle: 'old houses with raised verandas and tiled roofs, a temple chariot and festoons', far: 'a tall, tiered, carved and painted temple tower at the end of the street under a warm sky' }),
  scene('marina', 'Marina beach', 'Beach crowd', 'water', { flat: true,
    subject: 'a small potato on a sundal seller\u2019s bicycle', action: 'rides along a wide city beach on an evening',
    near: 'sand with footprints, hand-pushed corn roast carts with glowing coals, mango sellers with trays and beach balls', middle: 'snack shops, a small giant wheel, horse rides, waves and people walking', far: 'the open sea, a striped lighthouse and the city skyline' }),
  scene('entry', 'Hero entry', 'Convoy', 'crowd', {
    subject: 'a small potato hero in dark sunglasses beside a black vintage car', action: 'arrives in slow motion, steps out and turns to the camera while dust rises',
    near: 'the car, flying dust, leaves and drifting sparks', middle: 'a convoy of black cars, a warehouse yard, drums and a watching crowd', far: 'a low orange sun, cranes and smoke' }),
  scene('cricket', 'Gully cricket', 'Fielders', 'crowd', {
    subject: 'a small potato batter', action: 'plays a gully cricket match, ball after ball',
    near: 'a worn pitch, brick stumps, a bat and a rubber ball', middle: 'the bowler, fielders, walls and doorsteps', far: 'houses, clothes lines, overhead cables and sky' }),
  scene('chepauk', 'Chepauk stadium', 'Visitors', 'crowd', {
    first: 'first-person walk at eye height, with a wide lens, a slow pace and stops to look around; a drag turns the head and never moves the eye',
    subject: 'a visitor on a stadium tour', action: 'walks through the main gate and a tunnel to the empty ground, goes around the boundary, climbs a stand and looks around the whole bowl',
    near: 'gate posts, tunnel walls, steps, handrails and rows of yellow seats', middle: 'the outfield, the roped-off pitch, boundary boards and dugouts', far: 'steep stands all around, white cone roofs on masts and cables, a glass pavilion, floodlight towers and the sky' }),
];
