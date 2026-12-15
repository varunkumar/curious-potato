import { landscape, bloom } from './night.js';
import { looper } from './loop.js';
import { mountButtons } from '../shared/buttons.js';
import { mountHelp } from '../shared/help.js';
import { createSpud } from '../shared/spud.js';
import { sections } from './help.js';
import { label, layout, chords, shortcuts, keyboardNote } from './music.js';
import { play, sound } from './audio.js';
import { mountTips } from './tips.js';
import { devices } from './devices.js';

const get = selector => document.querySelector(selector);
const keys = get('#keys');
const range = get('#range');
const instrument = get('select');
const stage = get('#stage');
const orbit = get('#orbit');
const hold = get('#hold');
const spud = createSpud({ calm: true });
const ctx = get('section canvas').getContext('2d');
const voices = new Map();
const pedals = new Set();
const narrow = matchMedia('(max-width: 700px)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let start = 60;
let rotating = false;
let tilt = 12, angle = 0, drag;
let guide;
const loop = looper({ record: get('#record'), repeat: get('#repeat'), erase: get('#erase'), press, end, lights });
const full = () => innerWidth >= 960;
const octaves = () => full() ? 5 : narrow.matches ? 1 : 2;

function drawSpud(note = 60) {
  spud.lookAt(160 + (note - 60) * 10, 310);

  ctx.clearRect(0, 0, 320, 320);
  spud.draw(ctx, { x: 160, y: 182, r: 116 });
}

function drawKeys(container, first, count) {
  container.replaceChildren(...layout(first, count).map(({ note, black, left, width }) => {
    const key = document.createElement(container === range ? 'div' : 'button');
    key.className = 'key' + (black ? ' black' : '');
    key.dataset.note = note;
    key.style.left = left * 100 + '%';
    key.style.width = width * 100 + '%';
    key.style.setProperty('--tone', tone(note));
    if (container === range) {
      if (rotating || full() || (note >= start && note <= start + octaves() * 12)) key.classList.add('visible');
    } else {
      key.ariaLabel = label(note);
      key.disabled = rotating;
      const { shift, key: letter } = shortcuts[note - 36];
      const binding = (shift ? 'Shift+' : '') + letter;
      key.setAttribute('aria-keyshortcuts', binding);
      key.dataset.tip = label(note) + ' · ' + binding + (note === 72 ? ' or K' : '');
      if (!rotating) {
        if (!black) key.textContent = label(note);
        const badge = document.createElement('kbd');
        badge.textContent = (shift ? '⇧' : '') + letter;
        key.append(badge);
      }
      key.onclick = event => {
        if (event.detail === 0) {
          press('focus', note);
          lift('focus');
        }
      };
    }
    return key;
  }));
}

function render() {
  if (!full()) start = Math.min(start, 96 - 12 * octaves());
  get('#lower').disabled = rotating || start === 36;
  get('#higher').disabled = rotating || start + 12 * octaves() === 96;
  for (const pad of document.querySelectorAll('.pads button')) pad.disabled = rotating;
  drawKeys(range, 36, 5);
  drawKeys(keys, rotating || full() ? 36 : start, rotating ? 5 : octaves());
  transform();
  lights();
}

function tone(note) {
  return 'hsl(' + (note * 31 % 360) + ' 92% 74%)';
}

function lights() {
  const notes = new Set([...voices.values()].map(v => v.note));
  for (const key of document.querySelectorAll('.key')) {
    key.classList.toggle('lit', notes.has(+key.dataset.note));
  }
  get('output').textContent = [...notes].slice(-3).map(label).join(' ');
  drawSpud([...notes].at(-1));
}

function end(id) {
  const voice = voices.get(id);
  if (!voice) return;
  voice.release?.();
  if (voice.channel !== 'loop') loop.log(id);
  voice.fade();
  voices.delete(id);
}

function press(id, note, velocity = .8, channel = '', timbre = instrument.value) {
  if (guide?.isOpen || document.hidden) return;
  end(id);
  if (voices.size >= 24) end(voices.keys().next().value);
  if (!calm.matches && id !== 'mic') {
    const canvas = get('section canvas');
    for (const animation of canvas.getAnimations()) animation.cancel();
    canvas.animate([
      { transform: 'scale(1.05,.94)' },
      { transform: 'translateY(-9%) rotate(' + (note % 2 ? 5 : -5) + 'deg)' },
      { transform: 'none' },
    ], { duration: 320, easing: 'ease-out' });
  }
  const fade = bloom(get('#flowers'), note, tone(note), calm.matches);
  if (channel !== 'loop') loop.log(id, note, velocity, timbre);
  const release = id === 'mic' ? null : play(note, timbre, velocity);
  voices.set(id, { note, channel, release, fade, velocity });
  lights();
}

function sustained(voice) {
  return voice.release && (hold.ariaPressed === 'true' || pedals.has(voice.channel));
}

function lift(id) {
  const voice = voices.get(id);
  if (!voice) return;
  voice.up = true;
  if (!sustained(voice)) end(id);
  lights();
}

function pedal(channel, down) {
  if (down) pedals.add(channel);
  else pedals.delete(channel);
  for (const [id, voice] of voices) if (voice.up && !sustained(voice)) end(id);
  lights();
}

function clear() {
  loop.stop();
  for (const id of voices.keys()) end(id);
  pedals.clear();
  fingers.clear();
  lights();
}

hold.onclick = () => {
  hold.ariaPressed = String(hold.ariaPressed !== 'true');
  pedal('', false);
};
instrument.onchange = () => {
  instrument.blur();
  loop.changeInstrument(instrument.value);
  let changed = false;
  for (const voice of voices.values()) {
    if (!voice.release) continue;
    voice.release();
    voice.release = play(voice.note, instrument.value, voice.velocity);
    changed = true;
  }
  if (!changed && !get('#mic').matches('[aria-pressed=true]')) {
    const release = play(60, instrument.value, .65);
    setTimeout(release, 500);
  }
  get('.screen').textContent = '0' + (instrument.selectedIndex + 1) + ' ' + instrument.value;
};
get('#lower').onclick = () => { start -= 12; render(); };
get('#higher').onclick = () => { start += 12; render(); };

function transform() {
  const model = get('article');
  const radians = angle * Math.PI / 180;
  const pitch = tilt * Math.PI / 180;
  const height = Math.abs(Math.sin(radians)) * model.offsetWidth +
    Math.abs(Math.cos(radians)) * model.offsetHeight;
  const projected = Math.abs(Math.cos(pitch)) * height + Math.abs(Math.sin(pitch)) * 80;
  const scale = rotating ? Math.min(.94, stage.clientHeight * .91 / projected) : .99;
  // Hide the far faces on browsers that flatten nested controls.
  const x = Math.sin(pitch) * Math.sin(radians);
  const y = Math.sin(pitch) * Math.cos(radians);
  const z = Math.cos(pitch);
  const faces = { deck: z, base: -z, front: y, rear: -y, left: -x, right: x };
  for (const [name, normal] of Object.entries(faces)) {
    model.querySelector('.' + name).style.visibility = normal > 0.0001 ? 'visible' : 'hidden';
  }
  model.style.setProperty('--half-w', model.offsetWidth / 2 + 'px');
  model.style.setProperty('--half-h', model.offsetHeight / 2 + 'px');
  model.style.setProperty('--view', 'scale3d(' + [scale, scale, scale] + ') rotateX(' + tilt + 'deg) rotateZ(' + angle + 'deg)');
}

function view(active) {
  rotating = active;
  orbit.ariaPressed = String(active);
  document.body.classList.toggle('spin', active);
  tilt = active ? 42 : 12;
  angle = active ? -12 : 0;
  drag = null;
  render();
}

orbit.onclick = () => view(!rotating);
get('#reset').onclick = () => view(false);
for (const [index, pad] of document.querySelectorAll('.pads button').entries()) {
  function chord(id, down) {
    for (const offset of chords[index]) {
      const key = 'pad/' + index + '/' + id + '/' + offset;
      if (down) press(key, (full() ? 60 : start) + offset, .62);
      else lift(key);
    }
  }
  pad.onpointerdown = event => {
    if (event.button !== 0) return;
    event.stopPropagation();
    pad.setPointerCapture(event.pointerId);
    chord(event.pointerId, true);
  };
  pad.onlostpointercapture = event => chord(event.pointerId, false);
  pad.onclick = event => {
    if (event.detail === 0) {
      chord('focus', true);
      chord('focus', false);
    }
  };
}

stage.onpointerdown = event => {
  if (event.button !== 0) return;
  stage.setPointerCapture(event.pointerId);
  if (rotating) drag = { id: event.pointerId, x: event.clientX, y: event.clientY, tilt, angle };
  else slide(event);
};

const fingers = new Map();

function releaseFinger(pointer) {
  lift(fingers.get(pointer));
  fingers.delete(pointer);
}

function slide(event) {
  const key = document.elementFromPoint(event.clientX, event.clientY)?.closest('.key');
  const note = keys.contains(key) ? key?.dataset.note : undefined;
  const pointer = event.pointerId;
  const id = 'key/' + pointer + '/' + note;
  if (fingers.get(pointer) === id) return;
  releaseFinger(pointer);
  if (note) {
    fingers.set(pointer, id);
    press(id, +note);
  }
}
stage.onpointermove = event => {
  if (!stage.hasPointerCapture(event.pointerId)) return;
  if (!rotating) slide(event);
  else if (drag?.id === event.pointerId) {
    angle = drag.angle + (event.clientX - drag.x) * 360 / stage.clientWidth;
    tilt = drag.tilt - (event.clientY - drag.y) * 180 / stage.clientHeight;
    transform();
  }
};
stage.onlostpointercapture = event => {
  releaseFinger(event.pointerId);
  if (drag?.id === event.pointerId) drag = null;
};


addEventListener('keydown', event => {
  if (event.repeat || event.metaKey || event.altKey || event.ctrlKey || event.target === instrument) return;
  const note = keyboardNote(event.code, event.shiftKey);
  if (note === undefined || guide.isOpen) return;
  event.preventDefault();
  press(event.code, note);
});
addEventListener('keyup', event => lift(event.code));
addEventListener('blur', clear);
landscape(get('#night'));
addEventListener('resize', () => { landscape(get('#night')); render(); });
mountButtons(sound);
const disconnect = devices({ press, lift, pedal, clear, status: get('footer') });
mountTips();
guide = mountHelp({ title: 'How to play Key Garden', sections, onOpen: () => disconnect() });
render();
