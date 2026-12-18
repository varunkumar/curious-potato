import wordsUrl from './words.txt?url';
import commonUrl from './common.txt?url';
import { FIRST, LEVELS, createGraph, dailySeed, hint, makePuzzle, matches, shortestPath, trimTo } from './ladder.js';
import { defaultState, loadState, saveState } from './store.js';
import { createSound, SCALE } from '../shared/sound.js';
import { mountButtons } from '../shared/buttons.js';
import { mountHelp } from '../shared/help.js';
import { mountShare } from '../shared/share.js';
import { createSpud } from '../shared/spud.js';
import { fitCanvas, startLoop } from '../shared/canvas.js';
import { HELP } from './help.js';

const svg = (paths) => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
const ICONS = {
  hint: svg('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900V16h7v-2.100A6 6 0 0 0 12 3z"/>'),
  retry: svg('<path d="M4 12a8 8 0 1 0 3-6.200M4 4v5h5"/>'),
  random: svg('<rect x="4" y="4" width="16" height="16" rx="3"/><path class="solid" d="M8 8h2v2H8zM14 14h2v2h-2zM14 8h2v2h-2zM8 14h2v2H8z"/>'),
  meaning: svg('<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM4 20a2 2 0 0 0 2 2h13v-4"/><path d="M9 8h6"/>'),
  daily: svg('<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>'),
  level: (n) => svg(`<path d="M6 20v-5M12 20V10M18 20V5" opacity="0.3"/><path d="${['M6 20v-5', 'M6 20v-5M12 20V10', 'M6 20v-5M12 20V10M18 20V5'][n]}"/>`),
};

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sound = createSound();
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const differByOne = (a, b) => a.length === b.length && [...a].filter((c, i) => c !== b[i]).length === 1;

mountButtons(sound);
mountHelp(HELP);
mountShare({
  name: 'Rungs',
  lines: () => state.path,
  caption: () => (state.path.at(-1) === puzzle.target ? `${puzzle.start} to ${puzzle.target} in ${state.path.length} words` : `From ${puzzle.start} to ${puzzle.target}`),
});

const storage = (() => { try { return localStorage; } catch { return undefined; } })();
const lines = async (url) => (await (await fetch(url)).text()).split('\n').filter(Boolean);
const graph = createGraph(...(await Promise.all([lines(wordsUrl), lines(commonUrl)])));

let state = loadState(storage);
let puzzle = puzzleFor(state);
if (!validPath(state.path, puzzle)) state.path = [puzzle.start];
let open = null; // the index of the letter with the choice row
let ghost = null; // the word that the hint shows

function puzzleFor(s) {
  const base = s.mode === 'first' ? { start: FIRST.start, target: FIRST.target } : makePuzzle(graph, s.level, s.seed);
  return { ...base, par: shortestPath(graph, base.start, base.target) };
}
function validPath(path, p) {
  return path[0] === p.start && new Set(path).size === path.length && path.every((w, i) => graph.has(w) && (i === 0 || differByOne(path[i - 1], w)));
}
function begin(next) {
  state = { ...defaultState(), ...next };
  puzzle = puzzleFor(state);
  state.path = [puzzle.start];
  open = null; ghost = null;
  save(); render('New puzzle.');
}
const save = () => saveState(storage, state);
const randomSeed = () => Math.floor(Math.random() * 2 ** 32);

const tool = (name, label, icon, onClick) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tool';
  button.dataset.tool = name;
  button.setAttribute('aria-label', label);
  button.innerHTML = icon;
  button.addEventListener('click', onClick);
  return button;
};

const meanings = document.createElement('div');
meanings.className = 'meanings';
meanings.popover = 'auto';
meanings.setAttribute('aria-label', 'Word meanings');
document.body.append(meanings);

const levelNames = Object.keys(LEVELS);
const levelLabel = { easy: '3 letters', medium: '4 letters', hard: '5 and 6 letters' };
const tools = {
  hint: tool('hint', 'Hint', ICONS.hint, () => {
    const next = hint(graph, state.path, puzzle.target);
    if (!next) return;
    ghost = next; open = null; render(`Hint: ${next}.`);
  }),
  retry: tool('retry', 'Retry', ICONS.retry, () => {
    state.path = [puzzle.start]; open = null; ghost = null; save(); render('Start again.');
  }),
  meaning: tool('meaning', 'Word meanings', ICONS.meaning, () => {
    fillMeanings();
    meanings.showPopover();
  }),
  random: tool('random', 'Random puzzle', ICONS.random, () => begin({ level: state.level, mode: 'random', seed: randomSeed(), day: state.day })),
  daily: tool('daily', 'Daily puzzle', ICONS.daily, () => {
    if (state.mode === 'daily' && state.day === today()) return;
    begin({ level: state.level, mode: 'daily', seed: dailySeed(new Date(), state.level), day: today() });
  }),
  level: tool('level', '', '', () => {
    const level = levelNames[(levelNames.indexOf(state.level) + 1) % levelNames.length];
    begin({ level, mode: 'daily', seed: dailySeed(new Date(), level), day: today() });
  }),
};
$('tools').append(...Object.values(tools));

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function tiles(word, target, className = 'tile') {
  const marks = matches(word, target);
  return [...word].map((c, i) => el('span', marks[i] ? `${className} match` : className, c));
}

function add(word) {
  state.path = [...state.path, word];
  open = null; ghost = null;
  save();
  sound.playNote(SCALE[(state.path.length - 1) % SCALE.length], { instrument: 'bell' });
  render(word === puzzle.target ? `You reached ${word}.` : `Added ${word}.`);
}

function goBack(index) {
  state.path = trimTo(state.path, index);
  open = null; ghost = null;
  save(); render(`Back to ${state.path.at(-1)}.`);
}

function render(announce) {
  const { path } = state;
  const last = path.at(-1);
  const done = last === puzzle.target;
  const n = puzzle.start.length;

  tools.level.innerHTML = ICONS.level(levelNames.indexOf(state.level));
  tools.level.setAttribute('aria-label', `Level: ${levelLabel[state.level]}. Tap to change.`);
  tools.hint.disabled = done;

  const ladder = $('ladder');
  ladder.replaceChildren(...path.map((word, i) => {
    const li = el('li');
    li.style.setProperty('--n', n);
    if (i < path.length - 1) {
      const rung = el('button', 'rung past');
      rung.type = 'button';
      rung.setAttribute('aria-label', `Go back to ${word}`);
      rung.append(...tiles(word, puzzle.target));
      rung.addEventListener('click', () => goBack(i));
      li.append(rung);
    } else {
      const row = el('div', 'word');
      const marks = matches(word, puzzle.target);
      [...word].forEach((c, k) => {
        const letter = el('button', marks[k] ? 'letter match' : 'letter', c);
        letter.type = 'button';
        letter.disabled = done;
        letter.setAttribute('aria-label', `Change letter ${k + 1}, ${c}`);
        letter.setAttribute('aria-expanded', String(open === k));
        letter.addEventListener('click', () => { open = open === k ? null : k; ghost = null; render(); });
        row.append(letter);
      });
      li.append(row);
    }
    return li;
  }));

  const after = $('after');
  after.replaceChildren();
  if (done) {
    after.append(endPanel());
  } else if (ghost) {
    const button = el('button', 'ghost', ghost);
    button.type = 'button';
    button.setAttribute('aria-label', `Use the hint word ${ghost}`);
    button.addEventListener('click', () => add(ghost));
    after.append(button);
  } else if (open !== null) {
    const picks = graph.choices(last, open, new Set(path));
    if (picks.length) {
      const row = el('div', 'picks');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', 'Pick a letter');
      row.append(...picks.map((c) => {
        const pick = el('button', 'pick', c);
        pick.type = 'button';
        pick.setAttribute('aria-label', `${last.slice(0, open)}${c}${last.slice(open + 1)}`);
        pick.addEventListener('click', () => add(last.slice(0, open) + c + last.slice(open + 1)));
        return pick;
      }));
      after.append(row);
    } else {
      after.append(el('p', 'note', 'No new word fits here. Try another letter.'));
    }
  }

  const target = $('target');
  target.style.setProperty('--n', n);
  target.setAttribute('aria-label', `Target word: ${puzzle.target}`);
  const row = el('div', 'word');
  row.append(...tiles(puzzle.target, last));
  target.replaceChildren(row);

  if (announce) $('status').textContent = announce;
  (after.firstElementChild ?? ladder.lastElementChild)?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
}

function endPanel() {
  const panel = el('section', 'end');
  panel.setAttribute('aria-label', 'Your path and a shortest path');
  const mine = state.path.length;
  const best = puzzle.par.length;
  panel.append(el('p', '', mine === best ? `Your path has ${mine} words. It matches a shortest path.` : `Your path has ${mine} words. A shortest path has ${best} words.`));
  const columns = el('div', 'paths');
  for (const [title, list] of [['Your path', state.path], ['A shortest path', puzzle.par]]) {
    const column = el('div');
    column.append(el('h2', '', title));
    const ol = el('ol');
    ol.append(...list.map((w) => el('li', '', w)));
    column.append(ol);
    columns.append(column);
  }
  panel.append(columns);
  return panel;
}

// The words are plain text that can be selected. A browser or phone has its own Look Up for selected words.
function fillMeanings() {
  const list = el('ul');
  const shown = [...state.path, ...(state.path.at(-1) === puzzle.target ? [] : [puzzle.target])];
  list.append(...shown.map((word) => el('li', '', word)));
  meanings.replaceChildren(list);
  const current = list.children[state.path.length - 1];
  const range = document.createRange();
  range.selectNodeContents(current);
  getSelection().removeAllRanges();
  getSelection().addRange(range);
}

// The name and Spud, as on the home page.
const brand = $('spud');
const spud = createSpud({ calm });
let box = { width: 0, height: 0 };
fitCanvas(brand, (width, height) => { box = { width, height }; });
addEventListener('pointermove', (event) => {
  const b = brand.getBoundingClientRect();
  spud.lookAt(event.clientX - b.left, event.clientY - b.top);
});
brand.addEventListener('pointerdown', () => spud.react());
const context = brand.getContext('2d');
startLoop((dt) => {
  spud.update(dt);
  context.clearRect(0, 0, box.width, box.height);
  spud.draw(context, { x: box.width / 2, y: box.height * 0.56, r: Math.min(box.width, box.height) * 0.36 });
});

render();
