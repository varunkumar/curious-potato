// The state of the studio and the prompt that describes it.
import { CAMERAS } from './camera.js';
import { GROUPS, LOOKS } from './layers.js';
import { tuneWords } from './tune.js';
import { SCENES } from './scenes/list.js';

export const lookOf = (id) => LOOKS.find((look) => look.id === id);
export const sceneOf = (id) => SCENES.find((scene) => scene.id === id);
// A scene can replace the chase camera with the eyes of a person (`first`).
export const camerasOf = (id) => CAMERAS.map((c) => (c.id === 'chase' && sceneOf(id).first ? { ...c, label: 'First person', phrase: sceneOf(id).first } : c));

export const FLAT_VIEW = 'flat side view of layered sheets; the view pans, and near sheets move more than far sheets';
export const looksFor = (scene) => LOOKS.filter((look) => !look.flat || sceneOf(scene).flat);

// A style can open with its own camera and layers (`start`). The others open plain, behind the subject.
const startOn = (look) => [...(lookOf(look).start?.on ?? [])];
// A first-person scene always opens with the eyes of the person.
const startCamera = (look, scene) => (sceneOf(scene).first && !lookOf(look).flat ? 'chase' : lookOf(look).start?.camera ?? 'chase');
export const initialState = () => ({ scene: SCENES[0].id, look: LOOKS[0].id, camera: startCamera(LOOKS[0].id, SCENES[0].id), on: startOn(LOOKS[0].id) });

export const setLook = (state, id) => (looksFor(state.scene).some((l) => l.id === id) && id !== state.look ? { ...state, look: id, camera: startCamera(id, state.scene), on: startOn(id) } : state);
export function setScene(state, id) {
  if (!sceneOf(id) || id === state.scene) return state;
  // A flat style ends at a scene with no flat sheets.
  if (lookOf(state.look).flat && !sceneOf(id).flat) return setLook({ ...state, scene: id }, LOOKS[0].id);
  const eyes = !!sceneOf(id).first !== !!sceneOf(state.scene).first; // into or out of a first-person scene
  return { ...state, scene: id, camera: eyes ? startCamera(state.look, id) : state.camera };
}
export const setCamera = (state, id) => (!lookOf(state.look).flat && CAMERAS.some((c) => c.id === id) && id !== state.camera ? { ...state, camera: id } : state);

export function toggleLayer(state, id) {
  if (!lookOf(state.look).layers.some((l) => l.id === id)) return state;
  const on = state.on.includes(id) ? state.on.filter((other) => other !== id) : [...state.on, id];
  return { ...state, on };
}

// The Scene block is the only part that names a scene. `own` replaces it with the words of the person.
export function sceneBlock({ scene }, own = '') {
  if (own.trim()) return own.trim();
  const { subject, action, near, middle, far } = sceneOf(scene);
  return [`Subject: ${subject}.`, `Action: the subject ${action}.`, `Near: ${near}.`, `Middle: ${middle}.`, `Far: ${far}.`].join('\n');
}

// Motion layers move things. The other stages change how the picture looks.
export function buildPrompt(state, own = '', values) {
  const { phrase, quality, layers, flat } = lookOf(state.look);
  // A flat picture has no sun to turn and no camera to move around.
  const tuned = tuneWords(flat ? { ...values, sun: undefined, glow: undefined, turn: undefined, tilt: undefined } : values);
  const active = layers.filter((l) => state.on.includes(l.id));
  const stages = GROUPS.filter((g) => g.id !== 'motion').flatMap((g) => {
    const mine = active.filter((l) => l.group === g.id);
    return mine.length ? [`${g.label}: ${mine.map((l) => l.phrase).join('; ')}.`] : [];
  });
  const motion = active.filter((l) => l.group === 'motion').map((l) => l.phrase);
  return [
    '# Scene (replace this block for another scene)',
    sceneBlock(state, own),
    '',
    '# Style',
    `${phrase}.`,
    `Quality: ${quality}.`,
    '',
    '# Camera',
    `${[flat ? FLAT_VIEW : camerasOf(state.scene).find((c) => c.id === state.camera).phrase, ...tuned.camera].join('; ')}.`,
    '',
    '# Layers, in build order',
    ...(stages.length ? stages : ['None. Use plain grey shapes.']),
    ...(tuned.light.length ? [`Light settings: ${tuned.light.join('; ')}.`] : []),
    '',
    '# Motion',
    motion.length || tuned.motion.length ? `${[...motion, ...tuned.motion].join('; ')}.` : 'Only the action of the scene.',
    '',
    '# How to build',
    flat ? '- Make all art yourself. Each sheet is a set of cut shapes.' : '- Make all 3D models and art yourself. Draw textures and skies as art files.',
    flat ? '- Build plain sheets, the pan and the action first. Then add one layer at a time.' : '- Build grey shapes, the camera and the action first. Then add one layer at a time.',
    '- Give each layer a switch. Take a screenshot with it off and on.',
    flat ? '- A 2D canvas, 30 frames per second on a phone, all art original. Draw each sheet once, then only move it.'
      : '- Three.js and WebGL2, 30 frames per second on a phone, all art original.',
    ...(active.length ? ['', '# Checks', ...active.map((l) => `- With ${l.label} on, ${l.check}.`)] : []),
  ].join('\n');
}
