import { birdsong } from './birdsong.js';
import { createSpud } from '../shared/spud.js';
import { woodland } from './woodland.js';
import { mountButtons } from '../shared/buttons.js';
import { mountHelp } from '../shared/help.js';
import { mountShare } from '../shared/share.js';
import { createSound } from '../shared/sound.js';
import { sections } from './help.js';
import { flock, hop, stopwatch } from './flock.js';
import { plumage } from './bird.js';

woodland();
const spud = createSpud({ calm: true });
spud.draw(document.querySelector('h1 canvas').getContext('2d'), { x: 100, y: 112, r: 68 });

let startSong;
let stopSong;
function updateSong() {
  if (suspended || !startSong) {
    stopSong?.();
    stopSong = null;
  } else {
    stopSong ??= startSong();
  }
}

const sound = createSound({
  onAudioChange(ctx, output, muted) {
    startSong = muted ? null : () => birdsong(ctx, output);
    updateSong();
  },
});
mountButtons(sound);
const help = mountHelp({ onOpen: () => sync(true), title: 'How to play StillWing', sections });
const grove = document.querySelector('#grove');
mountShare({
  name: 'StillWing',
  lines: () => (won ? ['I found the', 'still bird in', `${time.textContent}`, result.textContent] : ['Can you find the', 'bird that stays still?']),
});
const play = document.querySelector('#play');
const status = document.querySelector('[role=status]');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const pause = document.querySelector('#pause');
const misses = new Map();
function clearMisses() {
  for (const [button, timer] of misses) {
    clearTimeout(timer);
    button.classList.remove('miss');
  }
  misses.clear();
}

let movers;
let won;
let paused;
const flights = new Map();

const time = document.querySelector('time');
const result = document.querySelector('#result');
let clock;
let guesses;
let suspended;

function tick() {
  const value = clock.read(performance.now());
  if (time.textContent !== value) time.textContent = value;
}

function sync(open = help.isOpen) {
  suspended = paused || open || document.hidden || won;
  updateSong();
  clock.run(!suspended, performance.now());
  tick();
  grove.inert = suspended;
  for (const animation of flights.values()) {
    if (animation.playState === 'finished') continue;
    if (suspended) animation.pause();
    else animation.play();
  }
}

document.querySelector('.guide').addEventListener('close', () => sync());
document.addEventListener('visibilitychange', () => sync());
setInterval(() => { if (!suspended) tick(); }, 200);

function setPaused(value) {
  paused = value;
  pause.setAttribute('aria-label', paused ? 'Resume hops' : 'Pause hops');
  pause.classList.toggle('paused', paused);
  sync();
}
pause.onclick = () => setPaused(!paused);

function jump(svg) {
  const { x, y, duration, delay } = hop();
  const positions = [[0,0], [x/2,-y], [x,0], [x,0], [x/2,-y], [0,0]];
  const frames = positions.map(([dx, dy]) => ({
    transform: `translate(${dx}%,${dy}%)`,
    easing: dy ? 'ease-in' : 'ease-out',
  }));
  const animation = svg.animate(frames, { duration, delay, fill: 'both' });
  flights.set(svg, animation);
  if (suspended) animation.pause();
  return animation.finished.then(() => {
    if (flights.get(svg) !== animation) return;
    flights.delete(svg);
    animation.cancel();
    if (!calm.matches) jump(svg);
  }, () => {});
}

function stop() {
  for (const animation of flights.values()) animation.cancel();
  flights.clear();
}

function select(button, bird) {
  if (suspended) return;
  guesses++;
  if (!bird.still) {
    button.classList.add('miss');
    clearTimeout(misses.get(button));
    misses.set(button, setTimeout(() => {
      button.classList.remove('miss');
      misses.delete(button);
    }, 2500));
    status.textContent = 'That bird moves.';
    sound.playNote(220, { instrument: 'tabla' });
    return;
  }
  clearMisses();
  won = true;
  stop();
  sync();
  result.textContent = guesses === 1 ? 'First try!' : guesses + ' tries';
  if (!calm.matches) {
    document.querySelector('h1 canvas').animate([
      { transform: 'none' },
      { transform: 'translateY(-24%) rotate(-15deg)' },
      { transform: 'none' },
    ], { duration: 440, iterations: 2, easing: 'ease-in-out' });
  }
  pause.hidden = play.hidden = true;
  button.classList.add('found');
  document.body.classList.add('won');
  status.textContent = `You found the still bird in ${time.textContent}. ${result.textContent}`;
  for (const note of [659, 988, 1318]) sound.playNote(note, { instrument: 'xylophone' });
}

function motion() {
  stop();
  pause.hidden = won || calm.matches;
  setPaused(false);
  play.hidden = won || !calm.matches;
  if (!won && !calm.matches) movers.forEach(jump);
}

function start() {
  stop();
  clearMisses();
  clock = stopwatch();
  guesses = 0;
  result.textContent = '';
  won = false;
  document.body.classList.remove('won');
  status.textContent = '';
  grove.replaceChildren();
  movers = [];

  flock().forEach((bird, i) => {
    const button = document.createElement('button');
    button.className = 'bird';
    button.setAttribute('aria-label', `Bird ${i + 1}`);
    button.innerHTML = plumage(bird, i);
    button.onclick = () => select(button, bird);
    grove.append(button);
    if (!bird.still) movers.push(button.firstElementChild);
  });
  motion();
}

play.onclick = async () => {
  play.disabled = true;
  await Promise.all(movers.map(jump));
  play.disabled = false;
};
document.querySelector('#again').onclick = start;
calm.onchange = motion;
start();
