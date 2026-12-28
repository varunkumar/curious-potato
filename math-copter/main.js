import { game, $, button, say } from '../shared/sky.js';
import { worlds, skills, problem, evaluate } from './problems.js';
import { sections } from './help.js';

import { scrollLayers } from '../shared/parallax.js';
import { rotor } from './rotor.js';
import { mountains } from '../shared/mountains.js';
import { submarine, ocean, splash } from './ocean.js';
const helicopter = `<svg class="helicopter" viewBox="-6 0 166 110" fill="#ffb833" stroke="#452a51" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
<path d="M80 12v26M72 78l-6 18m48-18 4 18M50 96h83l8-6" fill="none"/>
<path id="rotor" d="M18 12H147"/>
<path d="M60 51L21 43 12 28H5l4 34 49 10"/>
<g id="tail-rotor">
<circle cx="15" cy="50" r="17" fill="#fff" opacity=".38" stroke-width="2"/>
<path d="M15 33v34M-2 50h34" stroke-width="7" stroke="#392953"/>
<path d="M15 33v34M-2 50h34" stroke-width="3" stroke="white"/>
<circle cx="15" cy="50" r="5" fill="#f95855" stroke-width="2"/>
</g>
<path d="M82 28Q44 28 44 58T83 87H121Q162 85 144 55Q130 28 98 28Z"/>
<path d="M98 29Q134 27 147 61H96Q82 58 98 29" fill="#bbf9fc"/>
<path d="M108 43v6m19-6v6M66 74h15"/>
<path d="M52 53h27" stroke="#fff2d8" stroke-width="10"/></svg>`;
function alignWater() {
  const scene = $('scene');
  $('art').style.setProperty('--surface', scene.offsetTop + scene.offsetHeight / 2 + 'px');
}
const observer = new ResizeObserver(alignWater);
for (const el of [$('scene'), $('mission'), document.querySelector('header')]) observer.observe(el);
let steer = () => {},
  keys = () => {};
document.addEventListener('keydown', (e) => {
  if ($('scene').inert || document.querySelector('dialog[open]') || e.target.matches('select,input')) return;
  if (e.target.matches('button,a') && !e.key.startsWith('Arrow')) return;
  keys(e);
});
function render(p, { fx, finish }) {
  $('scene')
    .querySelectorAll('.gauge,.splash')
    .forEach((el) => el.remove());
  const main = document.querySelector('main');
  main.classList.toggle('sea', !!p.moves);
  main.style.setProperty('--count', p.deck.length);
  if (p.moves) $('art').innerHTML = ocean();
  else $('art').innerHTML = mountains();
  scrollLayers($('art'));
  $('player')
    .getAnimations()
    .forEach((a) => a.cancel());
  $('player').innerHTML = helicopter + (p.moves ? submarine : '');
  let submerged;
  function showCraft(altitude) {
    const below = !!p.moves && altitude >= 50;
    if (submerged === below) return;
    if (submerged !== undefined && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      splash($('scene'), $('player'), below);
    }
    submerged = below;
    $('player').classList.toggle('underwater', below);
  }
  if (!p.moves) $('player').classList.remove('underwater');
  $('fuel').hidden = !p.unit || p.goal.startsWith('Match');
  $('route').hidden = false;
  $('guide').textContent = '';
  $('progress').setAttribute('stroke-dasharray', '0 100');
  $('tiles').style.setProperty('--hold', '0%');
  const player = $('player'),
    tiles = [],
    solutions = new Set();
  const gauge = document.createElement('div');
  gauge.setAttribute('aria-hidden', 'true');
  gauge.className = 'gauge';
  if (p.moves) {
    $('scene').append(gauge);
    gauge.classList.add('depth');
    for (const value of [20, 10, 0, -10, -20]) {
      const tick = document.createElement('span');
      tick.style.top = (20 - value) * 2.5 + '%';
      tick.textContent = value;
      gauge.append(tick);
    }
  }
  let armed = false;
  const position = (total) => 50 - total * 2.3;
  let y = p.moves ? position(p.start) : 50,
    held = 0,
    selected = [],
    secondFill = false,
    complete = false;
  const height = (i) => (100 * (i + 0.5)) / p.deck.length;
  $('goal').textContent = p.goal;
  function aim() {
    player.style.top = y + '%';
    if (!player.getAnimations().length) showCraft(y);
    const i = Math.min(tiles.length - 1, Math.floor((y * tiles.length) / 100));
    for (const line of $('route').querySelectorAll('line')) {
      line.setAttribute('x1', p.moves ? '28%' : '21%');
      line.setAttribute('x2', '79%');
      line.setAttribute('y1', y + '%');
      line.setAttribute('y2', height(i) + '%');
    }
    $('route').hidden = complete || secondFill || tiles[i]?.disabled;
    tiles.forEach((el, j) => el.classList.toggle('aim', i === j && !el.disabled));
    return i;
  }
  function draw() {
    const result = evaluate(p, selected);
    $('readout').textContent = result.text + (p.need === 2 ? ' · ' + solutions.size + '/2 ways' : '');
    if (!$('fuel').hidden) {
      $('fuel').querySelector('strong').textContent = 'Fuel ' + result.total + '/' + p.unit;
      $('fuel').querySelector('span').textContent =
        result.total === p.unit ? 'Full' : ' · Need ' + (p.unit - result.total) + '/' + p.unit;
      $('tank').replaceChildren(
        ...Array.from({ length: p.unit }, (_, i) => {
          const cell = document.createElement('i');
          if (i < result.total) cell.className = 'full';
          return cell;
        }),
      );
      $('readout').textContent = p.need === 2 ? solutions.size + ' of 2 ways' : '';
    }
    if (p.moves || !$('fuel').hidden) {
      gauge.style.setProperty(
        '--fill',
        (p.moves ? (result.total + 20) * 2.5 : (result.total * 100) / p.unit) + '%',
      );
      const meter = document.createElement('meter');
      meter.className = 'sr-only';
      meter.min = p.unit ? 0 : -20;
      meter.max = p.unit || 20;
      meter.value = result.total;
      meter.setAttribute('aria-label', p.unit ? 'Fuel' : 'Position');
      $('readout').append(meter);
    }
    if (p.moves && selected.length) {
      const moves = selected.map((i) => (p.deck[i] >= 0 ? ' + ' + p.deck[i] : ' − ' + Math.abs(p.deck[i])));
      $('readout').firstChild.textContent =
        p.start +
        moves.join('') +
        ' = ' +
        result.total +
        (p.need === 2 ? ' · ' + solutions.size + '/2 ways' : '');
    }
    tiles.forEach((el, i) => (el.disabled = complete || secondFill || selected.includes(i)));
    aim();
  }
  function take(i, hovering = false) {
    if (complete || secondFill || !tiles[i] || tiles[i].disabled) return;
    armed = false;
    player.getAnimations().forEach((a) => a.cancel());
    const at = y;
    if (!hovering && !p.moves) y = height(i);

    held = -400;
    const proposed = [...selected, i],
      result = evaluate(p, proposed);
    const miss = result.error || solutions.has(result.id);
    if (p.moves && !hovering) y = position(miss ? p.start : result.total);
    if (p.moves && result.done && !miss) y = position(result.total);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const start = player
        .querySelector(player.classList.contains('underwater') ? 'svg:last-child' : '.helicopter')
        .getBoundingClientRect();
      const end = tiles[i].getBoundingClientRect();
      const distance = end.left - start.right + end.width * 0.6;
      const scale = $('scene').clientHeight / 100;
      const offset = (distanceY) => distanceY * scale + 'px';
      const trip = player.animate(
        [
          { translate: '0 ' + offset(at - y) },
          { translate: distance + 'px ' + offset(height(i) - y) },
          { translate: '0 0' },
        ],
        { duration: 850, easing: 'ease-in-out' },
      );
      if (p.moves) {
        // Change the vehicle as it crosses the surface on either leg of the trip.
        function follow() {
          if (trip.playState === 'idle') return;
          if (trip.playState === 'finished') {
            showCraft(y);
            return;
          }
          const t = trip.effect.getComputedTiming().progress;
          if (t !== null)
            showCraft(t < 0.5 ? at + (height(i) - at) * 2 * t : height(i) + (y - height(i)) * (2 * t - 1));
          requestAnimationFrame(follow);
        }
        follow();
      }
    }
    if (miss) {
      say(result.error || 'Try a different way.');
      fx(196);
      if (!p.good && !p.unit) selected = [];
      draw();
      return;
    }
    selected = proposed;
    say('');
    fx(440 + selected.length * 50);
    if (result.done) {
      solutions.add(result.id);
      if (solutions.size === (p.need || 1)) {
        complete = true;
        finish('Well done! ' + result.text);
      } else if (p.unit) {
        secondFill = true;
        say('First fill complete. Try a different combination next.');
        $('actions').replaceChildren();
        button('actions', 'Start second fill', () => {
          secondFill = false;
          selected = [];
          armed = false;
          held = 0;
          controls();
          draw();
          $('scene').focus({ preventScroll: true });
          say('Fill the same tank with a different combination.');
        });
      } else {
        selected = [];
        if (p.moves) y = position(p.start);
        say('One way found. Try a different first tile.');
      }
    }
    draw();
  }
  p.deck.forEach((value, i) => tiles.push(button('tiles', p.label ? p.label(value) : value, () => take(i))));
  const step = 100 / tiles.length;
  function move(d) {
    held = 0;
    y = Math.max(height(0), Math.min(height(tiles.length - 1), y + d));
    aim();
  }
  function changeLane(direction) {
    const next = Math.max(0, Math.min(tiles.length - 1, aim() + direction));
    move(height(next) - y);
  }
  function controls() {
    $('actions').replaceChildren();
    button('actions', 'Fly up', () => changeLane(-1));
    button('actions', 'Fly down', () => changeLane(1));
    button('actions', 'Take', () => take(aim()));
    button('actions', 'Undo', () => {
      selected.pop();
      if (p.moves) y = position(evaluate(p, selected).total);
      held = -500;
      say('');
      draw();
    });
  }
  controls();
  steer = (direction, dt) => {
    let hint = '';
    if (direction === null || complete || secondFill) {
      held = 0;
      armed = false;
    } else {
      if (direction) {
        armed = true;
        move(direction * dt * Math.min(0.046, step / 480));
      }
      const index = aim();
      const tile = tiles[index];
      if (!armed) hint = 'Move up or down, then hum to collect.';
      else if (tile.disabled) hint = 'Move to another answer.';
      else {
        hint = 'Hum to collect ' + tile.textContent + '. I’ll fly there and back.';
        if (!direction && (held += dt) >= 900) {
          armed = false;
          take(index, true);
          hint = complete || secondFill ? '' : 'Move to your next answer.';
        }
      }
    }
    if ($('guide').textContent !== hint) $('guide').textContent = hint;
    const fill = Math.max(0, held / 9);
    $('tiles').style.setProperty('--hold', fill + '%');
    $('progress').setAttribute('stroke-dasharray', fill + ' 100');
  };
  keys = (e) => {
    if (complete || secondFill) return;
    if (e.repeat && (e.key === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      return;
    }
    if (e.key.startsWith('Arrow')) {
      $('scene').tabIndex = -1;
      $('scene').focus({ preventScroll: true });
    }
    if (e.key === 'ArrowUp') changeLane(-1);
    else if (e.key === 'ArrowDown') changeLane(1);
    else if (e.key === 'Enter' || e.code === 'Space') take(aim());
    else return;
    e.preventDefault();
  };
  draw();
}
game({
  worlds,
  skills,
  sections,
  controlledAdvance: true,
  ambience: rotor,
  generate: problem,
  render,
  input: (...args) => steer(...args),
});

for (const id of ['world', 'skill']) {
  $(id).addEventListener('change', () => {
    $('scene').focus({ preventScroll: true });
  });
}
