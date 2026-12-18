import { colors } from '../shared/colors.js';
import { createSound, SCALE } from '../shared/sound.js';
import { createSpud } from '../shared/spud.js';
import { fitCanvas, startLoop } from '../shared/canvas.js';
import { attachPointers } from '../shared/input.js';
import { mountButtons } from '../shared/buttons.js';
import { mountHelp } from '../shared/help.js';
import { mountShare } from '../shared/share.js';
import { HELP } from './help.js';
import { createWorld } from './world.js';
import { drawBasket, drawCloud, drawLetter, drawLine, drawMarble } from './draw.js';
import { createLayer } from './gl.js';
import { countShort, createBag, parseWords, READY, shortWords } from './words.js';
import { createPanel } from './panel.js';
import wordsUrl from './words.txt?url';
import tamilUrl from './words-ta.txt?url';

const RAIN = 0.9; // seconds between two drops
const DRAG = 8; // pixels before a touch is a drag
const SPACING = 12; // pixels between two points of a drawn line
const PREVIEW = '#d9d3ea'; // a line that a finger still draws
const URLS = { en: wordsUrl, ta: tamilUrl };
const CHOICE = 'marble-rain-language';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const layer = createLayer(canvas); // the 3D marbles and lines, where the device can draw them
const sound = createSound();
const spud = createSpud({ calm });
const touches = new Map(); // each finger draws a line or holds the cloud
const cloud = { x: 0, y: 0, r: 0 };
const basket = { x: 0, y: 0, width: 0, height: 40 };
// Each language has its own letters, basket and word list.
const games = Object.fromEntries(Object.keys(URLS).map((key) =>
  [key, { bag: createBag(Math.random, key), caught: [], words: null, loading: null }]));
let lang = 'en';
try {
  if (localStorage.getItem(CHOICE) === 'ta') lang = 'ta';
} catch { /* storage is blocked */ }
let game = games[lang];
let size = { width: 0, height: 0 };
let world;
let time = 0;
let wait = 0.4;

// Two slopes to start with: a marble rolls off the first one onto the second one.
// Keeps the middle of a thing that is 2 * half wide on the screen.
function keepIn(x, half, width) {
  return Math.max(half, Math.min(width - half, x));
}

function starters({ width, height }) {
  const slope = (from, to, top) => {
    const rise = Math.min(Math.abs(to - from) * 0.22 * width, height * 0.18);
    world.addLine([{ x: from * width, y: top * height }, { x: to * width, y: top * height + rise }]);
  };
  slope(0.12, 0.62, 0.42);
  slope(0.86, 0.46, 0.66);
}

const fit = fitCanvas(canvas, (width, height) => {
  const share = size.width ? cloud.x / size.width : 0.5;
  size = { width, height };
  cloud.r = Math.max(28, Math.min(52, Math.min(width, height) * 0.08));
  cloud.x = share * width;
  cloud.y = cloud.r * 3.1 + 6;
  const basketShare = basket.width ? basket.x / (basket.full || width) : 0.5;
  basket.width = Math.max(100, Math.min(160, width * 0.3));
  basket.x = keepIn(basketShare * width, basket.width / 2, width);
  basket.y = height - basket.height - 12;
  basket.full = width;
  touches.clear();
  if (world) return world.resize(width, height);
  world = createWorld({ width, height });
});
// A slow page runs this code before the styles apply, and the canvas is still 300 by 150.
addEventListener('load', () => {
  fit();
  starters(size);
}, { once: true });

function drop(x, y) {
  world.drop(x + (Math.random() - 0.5) * 6, y, (Math.random() - 0.5) * 30).letter = game.bag();
}
const rain = () => {
  drop(cloud.x, cloud.y + cloud.r);
  spud.react(0.35);
};

const onCloud = ({ x, y }) =>
  Math.abs(x - cloud.x) < cloud.r * 2.1 && y > cloud.y - cloud.r * 2.6 && y < cloud.y + cloud.r;
const onBasket = ({ x, y }) => Math.abs(x - basket.x) < basket.width / 2 + 8 && y > basket.y - 24;

mountButtons(sound);
const help = mountHelp({ ...HELP, onOpen: () => touches.clear() });
mountShare({ name: 'Marble Rain', capture: () => [...document.querySelectorAll('main canvas')], caption: 'Marbles ring the lines' });

const clear = document.createElement('button');
clear.type = 'button';
clear.className = 'button clear';
clear.setAttribute('aria-label', 'Clear');
clear.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 10.5v6M14 10.5v6"/></svg>';
clear.addEventListener('click', () => {
  world.clear();
  touches.clear();
});

const play = document.createElement('button');
play.type = 'button';
play.className = 'button play';
play.disabled = true;
play.setAttribute('aria-label', 'Make words');
play.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1-4.5-4.3 6.1-.8z"/></svg>';
const language = document.createElement('button');
language.type = 'button';
language.className = 'button language';
language.setAttribute('aria-label', 'Tamil words');

document.body.append(clear, play, language);

const panel = createPanel({
  sound,
  onEnd(finished) {
    if (!finished) return; // a round that the player left keeps the letters
    game.caught = [];
    check();
  },
});

// The button works when the letters in the basket give enough words.
function check() {
  const letters = new Set(game.caught.map((marble) => marble.letter));
  play.disabled = !game.words || countShort(game.words.list, letters, lang) < READY;
}

// A word list loads only when its language is in use.
function load(key) {
  const target = games[key];
  target.loading ??= fetch(URLS[key])
    .then((response) => (response.ok ? response.text() : Promise.reject(new Error(response.statusText))))
    .then((text) => {
      const list = parseWords(text);
      target.words = { list: shortWords(list, key), set: new Set(list) };
      check();
    })
    .catch((error) => {
      target.loading = null; // the next switch tries again
      console.warn('No word game:', error);
    });
}

function speak(next) {
  lang = next;
  game = games[lang];
  language.setAttribute('aria-pressed', lang === 'ta');
  load(lang);
  check();
}

language.addEventListener('click', () => {
  speak(lang === 'ta' ? 'en' : 'ta');
  world.clearMarbles(); // they have letters of the other language
  try { localStorage.setItem(CHOICE, lang); } catch { /* storage is blocked */ }
});
speak(lang);

play.addEventListener('click', () => {
  touches.clear();
  panel.open(game.words.set, game.caught.map((marble) => marble.letter), lang);
});

addEventListener('pointermove', (event) => {
  const box = canvas.getBoundingClientRect();
  spud.lookAt(event.clientX - box.left, event.clientY - box.top);
});

attachPointers(canvas, {
  down(p) {
    // A touch can come before the first frame, while the layout still has the old size.
    fit();
    spud.lookAt(p.x, p.y);
    let held = { points: [{ x: p.x, y: p.y }] };
    if (onCloud(p)) held = { thing: cloud, half: cloud.r * 2, offset: p.x - cloud.x };
    else if (onBasket(p)) held = { thing: basket, half: basket.width / 2, offset: p.x - basket.x };
    touches.set(p.id, { ...held, start: { x: p.x, y: p.y }, dragged: false });
  },
  move(p) {
    const touch = touches.get(p.id);
    if (!touch) return;
    if (Math.hypot(p.x - touch.start.x, p.y - touch.start.y) > DRAG) touch.dragged = true;
    if (touch.points) {
      const last = touch.points.at(-1);
      if (Math.hypot(p.x - last.x, p.y - last.y) >= SPACING) touch.points.push({ x: p.x, y: p.y });
    } else if (touch.dragged) {
      touch.thing.x = keepIn(p.x - touch.offset, touch.half, size.width);
    }
  },
  up(p) {
    const touch = touches.get(p.id);
    if (!touch) return;
    touches.delete(p.id);
    if (p.cancelled) return;
    if (!touch.points) {
      if (!touch.dragged && touch.thing === cloud) rain();
    } else if (touch.dragged) {
      world.addLine([...touch.points, { x: p.x, y: p.y }]);
    } else {
      const line = world.lineAt(p.x, p.y);
      if (line) world.removeLine(line);
      else drop(p.x, p.y);
    }
  },
});

// The marbles that reach the basket go in.
function collect() {
  const half = basket.width / 2;
  const box = { left: basket.x - half, right: basket.x + half, top: basket.y - 12, bottom: basket.y + basket.height + 24 };
  for (const marble of world.catchInto(box)) {
    game.caught.push({ letter: marble.letter, color: colors.blobs[marble.color] });
    sound.playNote(SCALE[game.caught.length % SCALE.length] * 2, { instrument: 'bell' });
    spud.react(0.8);
    check();
  }
}

startLoop((dt) => {
  if (panel.isOpen || help.isOpen) return; // the rain waits
  time += dt;
  wait -= dt;
  if (wait <= 0) {
    wait = RAIN;
    rain();
  }
  for (const { line } of world.step(dt)) sound.playNote(SCALE[line.note], { instrument: 'xylophone' });
  collect();
  spud.update(dt);

  ctx.clearRect(0, 0, size.width, size.height);
  const scene = {
    lines: world.lines.map((line) => ({
      points: line.points,
      color: colors.blobs[line.note],
      ring: line.ring,
      shake: calm ? 0 : Math.sin(time * 60) * line.ring * 2.5,
    })),
    marbles: world.marbles.map((marble) => ({ ...marble, color: colors.blobs[marble.color] })),
  };
  for (const { points } of touches.values()) {
    if (points?.length > 1) scene.lines.push({ points, color: PREVIEW });
  }
  if (!layer?.draw(scene, size.width, size.height)) {
    for (const { points, color, ring, shake } of scene.lines) drawLine(ctx, points, color, ring, shake);
    for (const marble of scene.marbles) drawMarble(ctx, marble);
  }
  for (const marble of world.marbles) drawLetter(ctx, marble);
  drawBasket(ctx, basket, game.caught.slice(-10), game.caught.length);
  const bob = calm ? 0 : Math.sin(time * 1.6) * 3;
  spud.draw(ctx, { x: cloud.x, y: cloud.y - cloud.r * 1.35 + bob, r: cloud.r });
  drawCloud(ctx, cloud.x, cloud.y + bob, cloud.r);
});
