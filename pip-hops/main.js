import { game, $, button, say, landscape } from '../shared/sky.js';
import { worlds, skills, course, response } from './course.js';
import { sections } from './help.js';

$('scene').classList.add('pip');
$('player').innerHTML = `<svg viewBox="0 0 110 120" stroke="#3a2340" stroke-width="5" stroke-linejoin="round">
<path fill="#86e958" d="M54 40Q52 6 17 8Q22 32 54 29Q61 2 94 6Q90 30 56 27Z"/>
<g fill="#ff9050"><ellipse cx="28" cy="110" rx="17" ry="7"/><ellipse cx="81" cy="110" rx="17" ry="7"/></g>
<path fill="#ffde59" d="M6 77Q8 28 58 30Q99 30 104 79Q108 108 54 107T6 77Z"/>
<path fill="#fff6d6" stroke="none" d="M24 80Q28 54 51 63Q90 46 96 79Q96 101 58 102T24 80"/>
<path d="M45 73v8m34-8v8M55 84q7 9 14 0" fill="none" stroke-linecap="round"/>
<path stroke="#fa8982" stroke-linecap="round" d="M32 85h7m46 0h7"/></svg>`;
const cues = {
  Walk: '➜ Go',
  Stop: '✋ Stop',
  Jump: '★ Bell',
  Wait: '◉ Drum',
  Tap: '● Tap',
  Rest: '○ Rest',
  Hold: '▬ Hold',
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let input = () => {},
  stop = () => {},
  key = () => {};
document.addEventListener('keydown', (e) => {
  if (
    e.repeat ||
    $('scene').inert ||
    document.querySelector('dialog[open]') ||
    e.target.matches('input,select')
  )
    return;
  if (e.code === 'Space' && e.target.matches('button,a')) return;
  key(e);
});
function render({ sequence, widths, tempo }, { w, k, fx, finish, quiet }) {
  const beat = 60000 / tempo,
    rhythm = w === 1,
    memory = (rhythm && k === 4) || (w === 2 && k === 3);
  const positions = [108];
  const gaps = widths.map((width, j) => (sequence[j] === 'Walk' ? 0 : width));
  for (const gap of gaps) positions.push(positions.at(-1) + 216 + gap);
  const player = $('player'),
    marks = [];
  let i = 0,
    done = false,
    showing = false,
    animation,
    deadline = 0,
    hidden = false;
  let camera;
  let ignoreUntil = 0;
  let tone = null,
    duration = 0,
    silent = 0,
    locked = false;
  const timers = new Set();
  function later(fn, ms) {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  }
  function cancel() {
    timers.forEach(clearTimeout);
    timers.clear();
    quiet(false);
    showing = false;
    deadline = 0;
  }
  stop = () => {
    cancel();
    animation?.cancel();
    camera?.getAnimations().forEach((a) => a.cancel());
    hidden = false;
    draw();
  };
  $('goal').textContent = skills[w][k] + (rhythm ? ' · ' + tempo + ' bpm' : '');
  sequence.forEach(() => {
    const el = document.createElement('span');
    $('tiles').append(el);
    marks.push(el);
  });
  function draw() {
    marks.forEach((el, j) => {
      el.className = j < i ? 'past' : j === i ? 'current' : '';
      el.textContent = j < i ? '✓' : hidden ? '?' : w ? cues[sequence[j]] : sequence[j];
    });
    if (!camera) {
      const island = (x, width) => `<g transform="translate(${x} 248)">
      <rect width="${width}" height="116" fill="#ac6555" rx="18"/>
      <rect width="${width}" height="32" fill="#429858" rx="14"/>
      <rect width="${width}" height="18" fill="#b2ed61" rx="9"/>
      <path stroke="#e79a66" stroke-width="9" stroke-linecap="round" d="M27 52h20m48 32h27m30-30h16"/></g>`;
      const platforms = positions.map((x) => island(x - 108, 216)).join('');
      landscape(
        `<g id="track">${platforms}<g transform="translate(${positions.at(-1) + 32} 0)"><path d="M0 249V134" stroke="#533c61" stroke-width="8"/><path fill="#ff536d" d="M4 135l78 22-78 28Z"/></g></g>`,
      );
      camera = $('track');
    }
    camera.setAttribute('transform', 'translate(' + (108 - positions[i]) + ' 0)');
    $('readout').textContent = done ? 'Flower earned ✿' : i + ' / ' + sequence.length + ' steps';
  }
  function echo() {
    if (done) return;
    cancel();
    i = 0;
    hidden = false;
    showing = true;
    quiet(true);
    draw();
    say('Watch and listen');
    let time = 0;
    sequence.forEach((action, j) => {
      later(() => {
        marks.forEach((m, n) => (m.className = j === n ? 'current' : ''));
        if (action !== 'Rest') fx(action === 'Hold' ? 330 : 660, true);
      }, time);
      time += beat * (action === 'Hold' ? 2 : 1);
    });
    later(() => {
      showing = false;
      quiet(false);
      hidden = memory;
      draw();
      say('Your turn');
    }, time + 450);
  }
  function act(action) {
    if (done || showing || $('scene').inert) return;
    const target = sequence[i];
    if (action !== target) {
      say('Try again · ' + (w ? cues[target] : target));
      fx(185);
      deadline = 0;
      return;
    }
    if (rhythm && deadline && !calm.matches && Math.abs(performance.now() - deadline) > beat * 0.42) {
      say(performance.now() < deadline ? 'A little early. Try again.' : 'A little late. Try again.');
      deadline = 0;
      return;
    }
    const leap = action === 'Jump' || action === 'Glide';
    const distance = positions[i + 1] - positions[i];
    if (!calm.matches) {
      animation?.cancel();
      const duration = action === 'Glide' ? 750 : 400;
      const rise = leap ? '-95%' : '-16%';
      animation = player.animate([{ translate: '0 0' }, { translate: '45% ' + rise }, { translate: '0 0' }], {
        duration,
        easing: 'ease-in-out',
      });
      const offset = 108 - positions[i];
      camera.animate(
        [
          { transform: 'translateX(' + offset + 'px)' },
          { transform: 'translateX(' + (offset - distance) + 'px)' },
        ],
        { duration, easing: 'ease-in-out' },
      );
    }
    fx(leap ? 740 : 520);
    i++;
    done = i === sequence.length;
    draw();
    say('Good!');
    if (done) {
      cancel();
      finish('You crossed the course!');
      return;
    }
    if (w === 2 && !memory) later(signal, 350);
    if (rhythm) {
      deadline = performance.now() + beat * (action === 'Hold' ? 2 : 1);
      if (sequence[i] === 'Rest' && !calm.matches) {
        const step = i;
        later(
          () => {
            if (i === step && deadline) act('Rest');
          },
          beat * (action === 'Hold' ? 2 : 1),
        );
      }
    }
  }
  function signal() {
    if (w !== 2 || done || memory) return;
    const action = sequence[i];
    ignoreUntil = performance.now() + 850;
    if (action === 'Wait') fx(105, true, 'kick');
    else fx(action === 'Jump' ? 830 : action === 'Stop' ? 220 : 440, true);
  }
  const actions = rhythm
    ? ['Tap', 'Hold', 'Rest']
    : w === 2
      ? ['Walk', 'Stop', 'Jump', 'Wait']
      : k === 0
        ? ['Wake']
        : ['Walk', 'Stop', 'Jump', 'Glide'];
  if (w === 2 && !memory) button('actions', 'Hear cue', signal);
  if (rhythm || memory) button('actions', 'Play pattern', echo);
  actions.forEach((a) => button('actions', a, () => act(a)));
  key = (e) => {
    const action = {
      w: 'Walk',
      s: 'Stop',
      j: 'Jump',
      g: 'Glide',
      h: 'Hold',
      r: 'Rest',
      a: 'Wait',
      ' ': rhythm ? 'Tap' : 'Wake',
    }[e.key.toLowerCase()];
    if (actions.includes(action)) {
      e.preventDefault();
      act(action);
    }
  };
  input = (direction, dt) => {
    if (direction === null || showing || done || performance.now() < ignoreUntil) {
      tone = null;
      duration = silent = 0;
      locked = false;
      return;
    }
    if (direction === 1) {
      silent += dt;
      if (silent > 90 && tone !== null) {
        const action = rhythm
          ? duration >= 500
            ? 'Hold'
            : 'Tap'
          : w === 0 && k === 0
            ? 'Wake'
            : response(tone, duration);
        tone = null;
        duration = 0;
        locked = false;
        act(action);
      } else if (silent > 850 && ['Stop', 'Wait', 'Rest'].includes(sequence[i])) {
        silent = 0;
        act(sequence[i]);
      }
    } else {
      silent = 0;
      if (locked) return;
      tone = tone === null ? direction : Math.min(direction, tone);
      duration += dt;
      if (duration >= 500) {
        act(rhythm ? 'Hold' : w === 0 && k === 0 ? 'Wake' : response(tone, duration));
        tone = null;
        duration = 0;
        locked = true;
      }
    }
    if (silent > 90) locked = false;
  };
  draw();
}
game({
  worlds,
  skills,
  sections,
  generate: course,
  render,
  input: (...args) => input(...args),
  stop: () => stop(),
});
