// What you hear in each scene.
// beds: [sound, level, 'moves' if it follows the speed]. life: [sounds, shortest wait, longest wait, level, how far 0 to 1].
// acts: what an action button or a scene event plays: a list of [sound, level, how far, delay].
import * as machines from './machines.js';
import * as nature from './nature.js';
import * as voices from './voices.js';

const { BIRDS, ...outside } = nature;
export const MAKERS = {
  ...machines, ...outside, ...voices, ...BIRDS,
  night: () => nature.insects(9, true),
  kids: () => voices.babble(8, 5, true),
  street: () => voices.babble(6, 6),
  bikePass: () => machines.pass('bike'), autoPass: () => machines.pass('auto'), busPass: () => machines.pass('bus'), carPass: () => machines.pass('car'),
  softChuff: () => machines.chuff(0.7),
};

// These come from the files in public/pocket-worlds/sounds/. Code cannot make these calls sound real.
export const RECORDINGS = ['roar', 'trumpet', 'peacock', 'forest', 'surf'];

const COMMON = {
  splash: [['splash', 0.5, 0.15]], puddle: [['splash', 0.16, 0.1]], stroke: [['stroke', 0.42, 0.1]],
  hit: [['bat', 0.6, 0.2]], bat: [['bat', 0.75, 0.25]], bounce: [['bounce', 0.4, 0.15]], wicket: [['wicket', 0.6, 0.2]], catch: [['catchBall', 0.4, 0.3]], steps: [['steps', 0.22, 0.25]],
  roar: [['roar', 0.6, 0.35]], trumpet: [['trumpet', 0.42, 0.35]], call: [['bulbul', 0.3, 0.3]], whistle: [['wolfWhistle', 0.2, 0.3]],
  cheer: [['cheer', 0.4, 0.3]], appeal: [['appeal', 0.55, 0.25]], horn: [['bulbHorn', 0.35, 0.2]],
  door: [['door', 0.75, 0.2]], glasses: [['glasses', 0.4, 0.2]], boom: [['boom', 0.65, 0.35]],
};
const place = (room, rest) => ({ room, beds: [], life: [], ...rest, acts: { ...COMMON, ...rest.acts } });

// room: [seconds of echo, brightness of the echo]
export const PLACES = {
  street: place([0.9, 2600], {
    engine: 'auto', engineLevel: 0.3,
    beds: [['cityHum', 0.3], ['street', 0.1], ['roll', 0.14, 'moves']],
    life: [[['beep', 'carHorn', 'busHorn', 'bulbHorn'], 2, 7, 0.13, 0.85], [['bikePass', 'autoPass', 'busPass', 'carPass'], 4, 10, 0.24, 0.35], [['crow', 'sparrow'], 4, 11, 0.09, 0.6], [['vendor', 'bikeBell', 'dog'], 7, 16, 0.09, 0.8]],
    acts: { whistle: [['bikeBell', 0.3, 0.15]], cheer: [['kidShout', 0.3, 0.3], ['kidShout', 0.25, 0.4, 0.35]] },
  }),
  track: place([0.4, 4200], {
    engine: 'toy', engineLevel: 0.17,
    beds: [['room', 0.2], ['plastic', 0.45, 'moves']],
    life: [[['zoom'], 5, 12, 0.05, 0.6], [['boing', 'click'], 9, 20, 0.05, 0.7]],
    acts: { roar: [['zoom', 0.32, 0.15]], whistle: [['boing', 0.35, 0.2], ['click', 0.4, 0.2, 0.85]], horn: [['toyHorn', 0.32, 0.15]] },
  }),
  backwater: place([1.3, 3000], {
    beds: [['lapping', 0.62], ['leaves', 0.16], ['insects', 0.16]],
    life: [[['bulbul', 'warbler', 'sparrow'], 1.5, 5, 0.12, 0.5], [['koel', 'dove'], 9, 18, 0.13, 0.7], [['frog'], 2, 6, 0.12, 0.45], [['crow'], 12, 26, 0.07, 0.8]],
    acts: { call: [['flock', 0.32, 0.3], ['parrots', 0.2, 0.4, 0.9]], horn: [['conch', 0.4, 0.4]] },
  }),
  hill: place([2.2, 2400], {
    engine: 'scooter', engineLevel: 0.3,
    beds: [['wind', 0.42], ['waterfall', 0.16], ['roll', 0.1, 'moves'], ['insects', 0.1]],
    life: [[['bulbul', 'warbler', 'cuckoo'], 2, 6, 0.12, 0.65], [['monkey'], 14, 30, 0.08, 0.85], [['beep', 'busHorn'], 10, 22, 0.08, 0.95], [['carPass', 'busPass'], 9, 20, 0.18, 0.4]],
    acts: { roar: [['blip', 0.42, 0.2]], call: [['monkey', 0.4, 0.4], ['monkey', 0.2, 0.9, 1.6]], horn: [['beep', 0.3, 0.35]] },
  }),
  market: place([0.8, 2800], {
    beds: [['babble', 0.62], ['sizzle', 0.3], ['night', 0.1], ['roll', 0.12, 'moves']],
    life: [[['vendor'], 2.5, 6, 0.2, 0.45], [['spatula', 'clank'], 3, 8, 0.09, 0.35], [['templeBell', 'bikeBell', 'handBell'], 6, 14, 0.08, 0.6], [['kidShout', 'dog'], 7, 16, 0.08, 0.7]],
    acts: { call: [['handBell', 0.32, 0.15]], whistle: [['whoosh', 0.35, 0.1], ['spatula', 0.12, 0.2, 0.5]] },
  }),
  train: place([1.8, 2400], {
    engine: 'train', engineLevel: 0.5,
    beds: [['rails', 0.5, 'moves'], ['wind', 0.16]],
    life: [[['bulbul', 'sparrow', 'crow'], 4, 10, 0.08, 0.6], [['cow'], 10, 22, 0.12, 0.75], [['steam'], 8, 16, 0.07, 0.2]],
    acts: { whistle: [['steamWhistle', 0.45, 0.45]], horn: [['toot', 0.4, 0.4]], splash: [['steam', 0.45, 0.2]], cheer: [['cheer', 0.26, 0.6]] },
  }),
  safari: place([2, 2200], {
    engine: 'jeep', engineLevel: 0.2,
    beds: [['forest', 0.55], ['leaves', 0.15], ['roll', 0.16, 'moves']],
    life: [[['peacock'], 12, 26, 0.12, 0.75], [['roar', 'trumpet'], 20, 40, 0.12, 0.95], [['koel'], 14, 28, 0.08, 0.8]],
    acts: { call: [['peacock', 0.5, 0.3]], roar: [['roar', 0.9, 0.3], ['flock', 0.2, 0.5, 0.9]], horn: [['carHorn', 0.28, 0.35]] },
  }),
  temple: place([1.6, 2600], {
    beds: [['babble', 0.2], ['wind', 0.1]],
    life: [[['handBell'], 4, 9, 0.12, 0.6], [['crow', 'sparrow', 'vendor'], 4, 10, 0.1, 0.65]],
    acts: { call: [['handBell', 0.35, 0.2]], horn: [['bikeBell', 0.3, 0.2]] },
  }),
  marina: place([0.9, 3000], {
    beds: [['surf', 0.55], ['wind', 0.2], ['babble', 0.1]],
    life: [[['crow', 'vendor', 'kidShout'], 3, 8, 0.12, 0.7]],
    acts: { horn: [['bikeBell', 0.3, 0.2]], cheer: [['cheer', 0.3, 0.4]], splash: [['whoosh', 0.3, 0.2]] },
  }),
  entry: place([1.6, 2600], {
    engine: 'convoy', engineLevel: 0.09, music: true,
    beds: [['drone', 0.22], ['wind', 0.14], ['babble', 0.1]],
    life: [[['carPass'], 7, 15, 0.16, 0.4], [['wolfWhistle', 'hey'], 6, 13, 0.08, 0.6]],
    acts: { horn: [['deepHorn', 0.36, 0.35]], roar: [['boom', 0.8, 0.35]], hit: [['glasses', 0.45, 0.2], ['stab', 0.4, 0.3, 0.15]] },
  }),
  cricket: place([0.7, 3000], {
    beds: [['kids', 0.42], ['cityHum', 0.2], ['leaves', 0.12]],
    life: [[['kidShout'], 2, 6, 0.18, 0.45], [['crow', 'sparrow', 'dog'], 4, 10, 0.1, 0.65], [['beep', 'bikeBell', 'autoPass', 'vendor'], 7, 16, 0.1, 0.8]],
    acts: { hit: [['whoosh', 0.3, 0.1]], call: [['appeal', 0.6, 0.25]], cheer: [['cheer', 0.55, 0.25]], horn: [['bikeBell', 0.3, 0.2]] },
  }),
  chepauk: place([2.4, 2400], { // an empty ground: wind, far voices and birds
    beds: [['wind', 0.24], ['cityHum', 0.14], ['babble', 0.05]],
    life: [[['sparrow', 'crow', 'dove'], 4, 11, 0.09, 0.7], [['clank', 'door'], 14, 30, 0.05, 0.9], [['autoPass', 'beep'], 14, 28, 0.05, 0.95]],
  }),
};
const ENGINE_SOUNDS = { toy: ['tick'], train: ['chuff', 'softChuff', 'clack'] };
export const engineSounds = (name) => (name ? ENGINE_SOUNDS[name] ?? [machines.ENGINES[name].pulse] : []);

// The hero music: 4 bars of 16 steps. [sound, level, steps, pitch in semitones for each step]
export const TEMPO = 98;
const every = (steps, bars = [0, 1, 2, 3]) => bars.flatMap((b) => steps.map((s) => b * 16 + s));
export const SCORE = [
  ['bigDrum', 0.34, every([0, 6, 8, 11])],
  ['parai', 0.3, every([2, 4, 7, 10, 12, 14, 15])],
  ['parai', 0.15, every([3, 5, 9, 13])],
  ['rim', 0.12, every([0, 2, 4, 6, 8, 10, 12, 14])],
  ['parai', 0.32, [56, 57, 58, 59, 60, 61, 62, 63], [0, 0, 2, 2, 4, 4, 5, 7]],
  ['stab', 0.44, [0, 3, 22, 32, 35, 54], [0, 0, -2, 0, 0, 1]],
  ['brassNote', 0.42, [8, 11, 14, 16, 26, 29, 40, 43, 46, 48, 52], [0, 3, 5, 7, 6, 3, 0, 3, 5, 8, 7]],
  ['hey', 0.22, [28, 30, 60]],
];
export const soundsOf = (p) => new Set([...p.beds.map(([n]) => n), ...engineSounds(p.engine), ...p.life.flatMap(([names]) => names), ...Object.values(p.acts).flat().map(([n]) => n), ...(p.music ? SCORE.map(([n]) => n) : []), 'rain', 'thunder']);
