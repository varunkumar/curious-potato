import { random, shuffle } from '../shared/rounds.js';
export const worlds = ['Find Your Voice', 'Rhythm River', 'Listen Carefully'];
export const skills = [
  ['Wake Pip', 'Walk and rest', 'Jump', 'Glide', 'Meadow mix'],
  ['Two beats', 'Uneven beats', 'Short and long', 'Silent beat', 'Memory'],
  ['Go and stop', 'Bell', 'Ignore the drum', 'Remember', 'Signal mix'],
];
export function course(w, k, seed) {
  const r = random(seed);
  const repeat = (n, fn) => Array.from({ length: n }, fn);
  const mix = (list) => shuffle(list, r);
  const pair = () => ['Walk', 'Stop'];
  const sequence =
    w === 0
      ? [
          repeat(2 + r(3), () => 'Wake'),
          repeat(2 + r(3), pair).flat(),
          repeat(2 + r(4), () => 'Jump'),
          repeat(1 + r(3), () => 'Glide'),
          ['Walk', ...mix(['Jump', 'Glide', 'Walk']), 'Stop'],
        ][k]
      : w === 1
        ? [
            ['Tap', 'Tap'],
            ['Tap', ...mix(['Tap', 'Rest']), 'Tap'],
            mix(['Tap', 'Hold', ...repeat(r(3), () => (r(2) ? 'Tap' : 'Hold'))]),
            ['Tap', ...mix(['Rest', 'Tap', 'Tap'])],
            ['Tap', ...repeat(2 + r(4), () => (r(3) ? 'Tap' : 'Rest'))],
          ][k]
        : [
            repeat(2 + r(3), pair).flat(),
            repeat(2 + r(4), () => 'Jump'),
            mix(['Wait', 'Jump', 'Jump', 'Wait']),
            mix(['Walk', 'Jump', ...(r(2) ? ['Stop'] : [])]),
            mix(['Wait', 'Walk', 'Jump', 'Stop', 'Jump']),
          ][k];
  const tempo = 75 + r(16);
  const widths = sequence.map(
    (action) => ({ Jump: 85 + r(36), Glide: 145 + r(36), Walk: 40 + r(31) })[action] || 0,
  );
  return { sequence, widths, tempo, key: JSON.stringify([sequence, w === 1 ? tempo : widths]) };
}

export function response(direction, ms) {
  if (direction === 1) return 'Stop';
  if (direction === 0) return 'Walk';
  return ms >= 500 ? 'Glide' : 'Jump';
}
