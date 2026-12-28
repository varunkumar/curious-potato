import { game, $, button, say } from '../shared/sky.js';
import { worlds, skills, course, response } from './course.js';
import { stage } from './stage.js';
import { sections } from './help.js';

$('scene').classList.add('pip');
$('player').innerHTML = `<svg viewBox="0 0 110 120" stroke="#3a2340" stroke-width="5" stroke-linejoin="round">
<path fill="#86e958" d="M54 40Q52 6 17 8Q22 32 54 29Q61 2 94 6Q90 30 56 27Z"/>
<g fill="#ff9050"><ellipse cx="28" cy="110" rx="17" ry="7"/><ellipse cx="81" cy="110" rx="17" ry="7"/></g>
<path fill="#ffde59" d="M6 77Q8 28 58 30Q99 30 104 79Q108 108 54 107T6 77Z"/>
<path fill="#fff6d6" stroke="none" d="M24 80Q28 54 51 63Q90 46 96 79Q96 101 58 102T24 80"/>
<path d="M45 73v8m34-8v8M55 84q7 9 14 0" fill="none" stroke-linecap="round"/>
<path stroke="#fa8982" stroke-linecap="round" d="M32 85h7m46 0h7"/></svg>`;
const cues = { Walk: '➜ Arrow', Stop: '✋ Hand', Jump: '★ Bell', Wait: '◉ Drum' };
const voice = {
  Wake: 'Make a short sound, then pause.',
  Walk: 'Hum softly, then pause.',
  Stop: 'Stay quiet for a moment.',
  Jump: 'Make one short, louder sound.',
  Glide: 'Hold a louder sound for half a second.',
  Tap: 'Make one short sound.',
  Hold: 'Hold a sound for half a second.',
  Rest: 'Stay quiet for one beat.',
  Wait: 'Stay quiet for a moment.',
};
const keys = {
  Wake: 'Space',
  Tap: 'Space',
  Walk: 'W',
  Stop: 'S',
  Jump: 'J',
  Glide: 'G',
  Rest: 'R',
  Hold: 'H',
  Wait: 'A',
};
const lessons = [
  [
    'Wake Pip at each flower',
    'Walk one step, then stop',
    'Jump over each gap',
    'Glide over the wide gaps',
    'Follow the path to the flag',
  ],
  [
    'Copy two taps',
    'Leave a gap on the empty beat',
    'Copy short and long sounds',
    'Stay quiet on the empty beat',
    'Remember the beat pattern',
  ],
  [
    'Walk on the arrow. Stop at the hand.',
    'Jump when the bell rings',
    'Jump for bells. Wait for drums.',
    'Remember the signs in order',
    'Match each sign to a move',
  ],
];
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
  if (e.code === 'Space' && e.target.matches('button,a,summary')) return;
  key(e);
});
function render({ sequence, widths, tempo }, { w, k, fx, finish, quiet }) {
  const rhythm = w === 1,
    memory = (rhythm && k === 4) || (w === 2 && k === 3),
    beat = 60000 / tempo;
  const courseView = stage(w, sequence, widths, calm);
  const actions = Object.keys(keys).filter((action) => sequence.includes(action));
  const controls = new Map();
  const marks = sequence.map(() => {
    const el = document.createElement('span');
    $('tiles').append(el);
    return el;
  });
  let needsDemo = memory;
  let beatAnimation;
  let i = 0,
    done = false,
    showing = false,
    hidden = false,
    practice = calm.matches,
    deadline = 0,
    ignoreUntil = 0;
  let tone = null,
    duration = 0,
    silent = 0,
    locked = false,
    release = true;
  const timers = new Set();
  const label = (action) => (w === 2 ? cues[action] : action);
  $('goal').textContent = lessons[w][k];
  function later(fn, ms) {
    const timer = setTimeout(() => {
      timers.delete(timer);
      fn();
    }, ms);
    timers.add(timer);
  }
  function cancel() {
    timers.forEach(clearTimeout);
    timers.clear();
    showing = false;
    deadline = 0;
    quiet(false);
    beatAnimation?.cancel();
    courseView.stop();
  }
  function prompt(action) {
    if (done) return 'Pip reached the flag!';
    if (needsDemo && !showing) return 'Choose Show me to learn the pattern.';
    if (hidden) return 'What comes next?';
    if (showing) return label(action) + (w === 2 ? ' → ' + action : '');
    const mic = $('mic').getAttribute('aria-pressed') === 'true';
    if (mic && release) return 'Pause after calibration. Then make your first sound.';
    const hint = mic ? voice[action] : action + ' · ' + keys[action];
    if (w === 2) return label(action) + ' → ' + hint;
    if (action === 'Rest' && !practice && deadline) return 'One silent beat. Wait…';
    if (!mic && action === 'Hold') return 'Choose Hold once for two beats (H).';
    return mic ? action + ' · ' + hint : 'Choose ' + action + ' or press ' + keys[action] + '.';
  }
  function draw(index = i) {
    marks.forEach((el, n) => {
      el.className = n < i ? 'past' : n === index ? 'current' : 'future';
      el.textContent =
        n < i ? '✓' : hidden ? '?' : w === 2 && n > index && !showing ? '•' : label(sequence[n]);
    });
    $('readout').textContent = done
      ? 'Flower earned ✿'
      : (showing ? 'Watch Pip' : 'Step ' + (i + 1) + ' of ' + sequence.length) +
        (rhythm && !practice ? ' · ' + tempo + ' bpm' : '');
    $('instruction').textContent = prompt(sequence[index]);
    example.disabled = showing;
    example.textContent = showing ? 'Watching…' : 'Show me';
    for (const [action, el] of controls) {
      el.disabled = showing || needsDemo;
      el.classList.toggle('suggested', !hidden && (!needsDemo || showing) && sequence[index] === action);
    }
  }
  function sound(action) {
    if (action === 'Rest') return;
    if (action === 'Wait') fx(105, true, 'kick');
    else fx({ Jump: 830, Walk: 440, Stop: 220, Hold: 330 }[action] || 660, true);
  }
  function cue() {
    if (done || showing) return;
    sound(sequence[i]);
    ignoreUntil = performance.now() + 580;
  }
  function demo() {
    if (done || showing) return;
    cancel();
    hidden = false;
    showing = true;
    quiet(true);
    say('Watch first. Then copy Pip.');
    let time = 0;
    for (let j = i; j < sequence.length; j++) {
      const action = sequence[j];
      later(() => {
        draw(j);
        courseView.step(j, true);
        sound(action);
        if (action === 'Hold') later(() => sound(action), beat);
      }, time);
      time += rhythm ? beat * (action === 'Hold' ? 2 : 1) : 1000;
    }
    later(() => {
      showing = false;
      quiet(false);
      needsDemo = false;
      hidden = memory;
      draw();
      say('Your turn');
      $('scene').focus({ preventScroll: true });
    }, time + 450);
  }
  function act(action, when = performance.now()) {
    if (done || showing || needsDemo || $('scene').inert) return;
    const target = sequence[i];
    beatAnimation?.cancel();
    if (action !== target) {
      deadline = 0;
      draw();
      say(w === 2 ? 'Try ' + target + ' for ' + label(target) + '.' : 'Try ' + target + ' again.');
      fx(185);
      return;
    }
    if (rhythm && !practice && deadline && Math.abs(when - deadline) > beat * 0.42) {
      const early = when < deadline;
      deadline = 0;
      draw();
      say(early ? 'Too soon. Try this beat again.' : 'A little late. Try this beat again.');
      return;
    }
    courseView.step(i);
    if (!['Wait', 'Stop', 'Rest'].includes(action)) fx(action === 'Jump' ? 740 : 520);
    i++;
    done = i === sequence.length;
    draw();
    if (done) {
      timers.forEach(clearTimeout);
      timers.clear();
      quiet(false);
      finish('You crossed the course!');
      return;
    }
    say(rhythm && !practice ? 'Keep the beat' : 'Good!');
    if (w === 2 && !memory) {
      const step = i;
      later(() => {
        if (step === i) cue();
      }, 300);
    }
    if (rhythm && !practice) {
      deadline = when + beat * (action === 'Hold' ? 2 : 1);
      if (!calm.matches)
        beatAnimation = marks[i].animate(
          [{ boxShadow: 'inset 0 0 #55db95' }, { boxShadow: 'inset 0 -8px #55db95' }],
          { duration: Math.max(1, deadline - performance.now()), fill: 'forwards' },
        );
      if (sequence[i] === 'Rest') {
        draw();
        const step = i,
          due = deadline;
        later(
          () => {
            if (i === step && deadline === due) act('Rest', due);
          },
          Math.max(0, due - performance.now()),
        );
      }
    }
  }
  const example = button('actions', 'Show me', demo);
  example.classList.add('example');
  if (w === 2 && !memory) button('actions', 'Hear cue', cue);
  if (rhythm) {
    const mode = button('actions', practice ? 'Play in time' : 'Practice', () => {
      beatAnimation?.cancel();
      practice = !practice;
      deadline = 0;
      hidden = false;
      mode.textContent = practice ? 'Play in time' : 'Practice';
      draw();
      say(practice ? 'Take your time.' : 'Your first tap sets the beat.');
    });
  }
  for (const action of actions)
    controls.set(
      action,
      button('actions', action, () => act(action)),
    );
  stop = () => {
    cancel();
    hidden = memory && !needsDemo;
    draw();
  };
  key = (e) => {
    const name = e.code === 'Space' ? 'Space' : e.key.toUpperCase();
    const action = actions.find((a) => keys[a] === name);
    if (action) {
      e.preventDefault();
      act(action);
    }
  };
  input = (direction, dt) => {
    if (!done && !showing) {
      const message = prompt(sequence[i]);
      if ($('instruction').textContent !== message) $('instruction').textContent = message;
    }
    if (direction === null) release = true;
    if (direction === null || showing || needsDemo || done || performance.now() < ignoreUntil) {
      tone = null;
      duration = silent = 0;
      locked = false;
      return;
    }
    if (release) {
      silent = direction === 1 ? silent + dt : 0;
      if (silent >= 160) {
        release = false;
        silent = 0;
      }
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
        const onset = performance.now() - duration - silent;
        tone = null;
        duration = 0;
        locked = false;
        act(action, onset);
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
        act(
          rhythm ? 'Hold' : w === 0 && k === 0 ? 'Wake' : response(tone, duration),
          performance.now() - duration,
        );
        tone = null;
        duration = 0;
        locked = true;
      }
    }
    if (silent > 90) locked = false;
  };
  draw();
  say(
    rhythm
      ? 'Show me plays the beat. Copy it when Pip stops.'
      : w === 2
        ? 'Hear the cue or follow the sign.'
        : 'Follow the gold step to the flag.',
  );
}
game({
  controlledAdvance: true,
  worlds,
  skills,
  sections,
  generate: course,
  render,
  input: (...args) => input(...args),
  stop: () => stop(),
});

for (const id of ['world', 'skill'])
  $(id).addEventListener('change', () => $('scene').focus({ preventScroll: true }));
