import { TUNE, tuneWords } from '../../pocket-worlds/tune.js';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { expect, test } from 'vitest';
import { viewKey } from '../../shared/spud-3d.js';
import { CAMERAS, viewOf } from '../../pocket-worlds/camera.js';
import * as kit from '../../pocket-worlds/kit.js';
import { GROUPS, LOOKS } from '../../pocket-worlds/layers.js';
import { createPace } from '../../pocket-worlds/pace.js';
import { buildPrompt, initialState, setLook, setScene, toggleLayer } from '../../pocket-worlds/prompt.js';
import { SCENES } from '../../pocket-worlds/scenes/list.js';
import { mixOf } from '../../pocket-worlds/sound.js';
import { ENGINES, newRevs, rev } from '../../pocket-worlds/sounds/machines.js';
import { MAKERS, PLACES, RECORDINGS, soundsOf } from '../../pocket-worlds/sounds/places.js';
import { WET } from '../../pocket-worlds/wet.js';

const skill = (name) => readFileSync(`skills/render-styles/${name}`, 'utf8');

test('the styles, scenes and cameras are the ones of the design', () => {
  expect(LOOKS.map((l) => l.id)).toEqual(['cinematic', 'miniature', 'pixel', 'paper', 'stopmotion', 'toon', 'blueprint', 'collage', 'watercolor']);
  expect(SCENES.map((s) => s.id)).toEqual(['street', 'track', 'backwater', 'hill', 'market', 'train', 'safari', 'temple', 'marina', 'entry', 'cricket', 'chepauk']);
  for (const look of LOOKS) for (const l of look.layers) expect(GROUPS.map((g) => g.id)).toContain(l.group);
  expect(CAMERAS.map((c) => c.id)).toEqual(['chase', 'side', 'low', 'high', 'top', 'iso', 'orbit']);
});

const CINEMA = ['textures', 'pbr', 'wet', 'glow', 'haze', 'shadows', 'focus', 'grade', 'bars'];
const TOY = ['props', 'plastic', 'shadows', 'focus'];

test('cinematic and miniature each open with their own camera and layers', () => {
  expect(initialState()).toMatchObject({ look: 'cinematic', camera: 'low', on: CINEMA });
  const toy = setLook(initialState(), 'miniature');
  expect(toy).toMatchObject({ camera: 'high', on: TOY });
  expect(toy.on).not.toContain('wet');
  expect(setLook(toy, 'cinematic')).toMatchObject({ camera: 'low', on: CINEMA });
  expect(setLook(toy, 'toon')).toMatchObject({ camera: 'chase', on: [] });
});

test('a first-person scene keeps the eyes of the person, and the style camera comes back after it', () => {
  const tour = setScene(initialState(), 'chepauk');
  expect(tour.camera).toBe('chase');
  expect(setLook(tour, 'miniature').camera).toBe('chase');
  expect(setScene(tour, 'street').camera).toBe('low');
});

test('a new style clears the layers, a new scene keeps them', () => {
  const state = toggleLayer(initialState(), 'rain');
  expect(setScene(state, 'train')).toEqual({ ...state, scene: 'train' });
  expect(setLook(state, 'toon').on).toEqual([]);
  expect(toggleLayer(state, 'plastic')).toBe(state);
});

test('only isometric drops perspective, only orbit moves, and a scene can move a camera', () => {
  for (const { id } of CAMERAS) {
    expect(viewOf(id, 0).ortho).toBe(id === 'iso');
    expect(JSON.stringify(viewOf(id, 0)) === JSON.stringify(viewOf(id, 3))).toBe(id !== 'orbit');
  }
  expect(Math.abs(viewOf('chase', 0).yaw)).toBeCloseTo(Math.PI);
  expect(viewOf('chase', 0, { views: { chase: { position: [0, 1, 9], target: [0, 1, 0], fov: 30 } } }).fov).toBe(30);
});

test('the prompt is a recipe: no layer or camera words name a scene', () => {
  const words = [...LOOKS.flatMap((l) => [l.phrase, l.quality, ...l.layers.map((x) => x.phrase)]), ...CAMERAS.map((c) => c.phrase)].join(' ');
  expect(words).not.toMatch(/\b(vehicle|driver|rickshaw|road|street|headlights|wheels|buildings)\b/i);
});

test('the prompt has each block, and the own scene replaces only the Scene block', () => {
  const state = toggleLayer(toggleLayer({ ...initialState(), on: [] }, 'rain'), 'textures');
  const text = buildPrompt(state);
  for (const head of ['# Scene', '# Style', '# Camera', '# Layers', '# Motion', '# How to build', '# Checks']) expect(text).toContain(head);
  expect(text).toContain('rickshaw');
  const mine = buildPrompt(state, '  A library where a cat sorts books.  ');
  expect(mine).toContain('A library where a cat sorts books.');
  expect(mine).not.toContain('rickshaw');
  expect(mine.split('# Style')[1]).toBe(text.split('# Style')[1]);
  expect(buildPrompt({ ...initialState(), on: [] })).toContain('plain grey shapes');
});

test('a first-person scene never asks for a chase camera, and its other cameras stay', () => {
  const tour = setScene(initialState(), 'chepauk');
  expect(buildPrompt(tour)).toContain('first-person walk at eye height');
  expect(buildPrompt(tour)).not.toContain('chase camera');
  expect(buildPrompt({ ...tour, camera: 'side' })).toContain('side tracking shot');
  expect(buildPrompt({ ...initialState(), camera: 'chase' })).toContain('chase camera');
});

test('the skill has each phrase of the styles and cameras', () => {
  for (const look of LOOKS) {
    const text = skill(`references/${look.id}.md`);
    for (const phrase of [look.phrase, look.quality, ...look.layers.map((l) => l.phrase)]) expect(text).toContain(phrase);
    expect(skill('SKILL.md')).toContain(`references/${look.id}.md`);
  }
  for (const { phrase } of CAMERAS) expect(skill('references/camera.md')).toContain(phrase);
  expect(skill('SKILL.md')).toMatch(/^---\nname: render-styles\ndescription: Use when /);
});

test('the sound follows the scene, rain adds rain, and quiet stops all', () => {
  expect(mixOf('street')).toMatchObject({ engine: 1, music: 0, rain: 0 });
  expect(mixOf('backwater')).toMatchObject({ engine: 0, place: 1 });
  expect(mixOf('entry').music).toBe(1);
  expect(mixOf('market', { rain: true }).rain).toBe(1);
  expect(Object.values(mixOf('street', { rain: true, quiet: true })).every((v) => v === 0)).toBe(true);
  expect(Object.keys(PLACES)).toEqual(SCENES.map((s) => s.id));
});

test('each sound in a scene has a maker or a recording', () => {
  for (const place of Object.values(PLACES)) for (const name of soundsOf(place)) if (!RECORDINGS.includes(name)) expect(MAKERS[name], name).toBeTypeOf('function');
});

test('the beach uses the surf recording', () => {
  expect(RECORDINGS).toContain('surf');
  expect(PLACES.marina.beds.map(([name]) => name)).toContain('surf');
});

test('each recording has a file, a public domain source and no code copy', () => {
  const sources = readFileSync('public/pocket-worlds/sounds/SOURCES.md', 'utf8');
  for (const name of RECORDINGS) {
    expect(existsSync(`public/pocket-worlds/sounds/${name}.mp3`), name).toBe(true);
    expect(sources).toContain(`${name}.mp3`);
    expect(MAKERS[name], name).toBeUndefined();
  }
  expect(sources).toContain('CC0');
});

test('the safari uses the forest recording and no made animal calls', () => {
  expect(PLACES.safari.beds.map(([name]) => name)).toContain('forest');
  for (const name of soundsOf(PLACES.safari)) expect(['monkey', 'deer', 'growl', 'parrots']).not.toContain(name);
});

test('the auto idles when it stops, and revs through its gears when it goes', () => {
  const auto = ENGINES.auto, run = (state, time, speed) => { let gears = 0; for (let t = 0; t < time; t += 0.02) { const next = rev(state, 0.02, { speed }, auto); if (next.gear !== state.gear) gears++; state = next; } return { state, gears }; };
  const still = run(newRevs(), 2, 0).state, go = run(still, 8, 1), fast = run(go.state, 8, 2.2), stop = run(fast.state, 8, 0).state;
  expect(still.hz).toBeCloseTo(auto.idle);
  expect(go.gears).toBe(2);
  expect(go.state.hz).toBeGreaterThan(auto.idle * 2);
  expect(fast.state.hz).toBeGreaterThan(go.state.hz);
  expect(stop.hz).toBeCloseTo(auto.idle, 0);
});

test('slow frames soften the picture, a long stop does not', () => {
  const softens = (ms) => { const pace = createPace(); for (let now = 0; now <= 4000; now += ms) if (pace(now)) return true; return false; };
  expect(softens(80)).toBe(true);
  expect(softens(16)).toBe(false);
  const pace = createPace();
  pace(0);
  expect(pace(60000)).toBe(false);
});

test('the wet ground is a thin broken layer, and the view angle redraws Spud', () => {
  expect(WET.fragmentShader).toContain('puddle');
  expect(Object.keys(WET.uniforms)).toEqual(expect.arrayContaining(['time', 'moved', 'rain']));
  const pose = { eyeX: 0, eyeY: 0, blink: 0, happy: 0 };
  expect(viewKey({ ...pose, yaw: 0.2 }, 100)).not.toBe(viewKey(pose, 100));
});

// Every scene must build with no browser and follow the contract.
for (const { id } of SCENES) {
  test(`the ${id} scene follows the contract`, async () => {
    const { default: create } = await import(`../../pocket-worlds/scenes/${id}.js`);
    const material = () => new THREE.MeshStandardMaterial();
    const art = () => Promise.resolve(null);
    const made = create({ THREE, paint: { material }, art, kit });
    for (const key of ['world', 'rider', 'others', 'props']) expect(made[key].isObject3D).toBe(true);
    expect(made.seat).toHaveLength(3);
    expect(made.sky).toHaveProperty('day');
    for (let time = 0; time < 30; time += 0.7) {
      made.update({ time, dt: 0.7, moved: time * 5, camera: new THREE.Vector3(0, 3, 6) });
      for (const part of [...made.rider.position.toArray(), ...made.rider.quaternion.toArray()]) expect(Number.isFinite(part)).toBe(true);
    }
    let triangles = 0;
    for (const root of [made.world, made.rider, made.others, made.props]) {
      root.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ?? o.geometry.attributes.position).count / 3 * (o.isInstancedMesh ? o.count : 1); });
    }
    expect(triangles).toBeLessThan(120000);
  });
}

test('a prompt names only the sliders that a person moved', () => {
  expect(tuneWords(TUNE)).toEqual({ light: [], camera: [], motion: [] });
  expect(tuneWords({ ...TUNE, sun: 30, turn: -20, speed: 0 })).toEqual({
    light: ['sun turned 30 degrees'],
    camera: ['turned -20 degrees around the subject'],
    motion: ['the action is paused'],
  });
  expect(buildPrompt(initialState(), '', { ...TUNE, speed: 2 })).toContain('speed 2 times normal');
});
