// The picture buttons: instruments, then record, play, seek, chords, beat, clear and songs.
import { ICONS } from './icons.js';
import { clock } from './staff.js';

const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
const title = (name) => name[0].toUpperCase() + name.slice(1);

export function mountToolbar({ instruments, onInstrument, onRecord, onPlay, onSeek, onLayer, onClear }) {
  const bar = document.createElement('div');
  bar.className = 'toolbar';
  const group = (label) => {
    const element = document.createElement('div');
    element.className = 'group';
    element.setAttribute('role', 'group');
    element.setAttribute('aria-label', label);
    bar.append(element);
    return element;
  };
  const button = (parent, name, className, onClick) => {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = `tool ${className}`;
    element.setAttribute('aria-label', title(name));
    element.innerHTML = icon(name);
    element.addEventListener('click', onClick);
    parent.append(element);
    return element;
  };

  // A button with a tip shows its name on hover, focus or a long press.
  const named = (parent, id, className, onClick) => {
    const element = button(parent, id, className, onClick);
    const tip = document.createElement('div');
    tip.id = `tip-${id}`;
    tip.className = 'tip';
    tip.setAttribute('popover', 'hint');
    tip.textContent = title(id);
    element.setAttribute('interestfor', tip.id);
    element.style.setProperty('anchor-name', `--${tip.id}`);
    tip.style.setProperty('position-anchor', `--${tip.id}`);
    parent.append(tip);
    return element;
  };
  const picks = group('Instrument');
  const choices = instruments.map((id) => [id, named(picks, id, 'instrument', () => onInstrument(id))]);
  const controls = group('Tune');
  const record = button(controls, 'record', 'record', onRecord);
  const play = button(controls, 'play', 'play', onPlay);

  // The time, and a slider to go to any time.
  const seek = document.createElement('div');
  seek.className = 'seek';
  const readout = document.createElement('span');
  readout.className = 'time';
  readout.setAttribute('aria-hidden', 'true'); // the slider says the same
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.step = '0.01';
  slider.setAttribute('aria-label', 'Seek');
  slider.addEventListener('input', () => onSeek(Number(slider.value)));
  seek.append(readout, slider);
  controls.append(seek);

  // The layers under the tune: each one is on or off.
  const layers = ['chords', 'beat'].map((id) => [id, named(controls, id, 'layer', () => onLayer(id))]);

  // Clear removes the whole tune, so it needs a second tap.
  let armed = 0;
  const disarm = () => {
    clearTimeout(armed);
    armed = 0;
    clear.classList.remove('armed');
    clear.setAttribute('aria-label', 'Clear');
  };
  const clear = button(controls, 'clear', 'clear', () => {
    if (armed) {
      disarm();
      onClear();
      return;
    }
    clear.classList.add('armed');
    clear.setAttribute('aria-label', 'Clear: tap again');
    armed = setTimeout(disarm, 2500);
  });

  const songs = button(controls, 'songs', 'songs', () => {});
  songs.setAttribute('aria-label', 'Songs and files');

  document.body.append(bar);
  // Safari and Firefox do not have `interestfor` yet.
  if (!('interestForElement' in HTMLButtonElement.prototype)) import('interestfor');
  let shown = '';
  let placed = '';

  // The time changes in almost every frame, so it has its own check.
  function place(position, end) {
    const key = `${position.toFixed(2)},${end}`;
    if (key === placed) return;
    placed = key;
    slider.max = String(end);
    slider.value = String(position);
    slider.disabled = !end;
    slider.style.setProperty('--done', end ? Math.min(1, position / end) : 0);
    readout.textContent = `${clock(position)} / ${clock(end)}`;
    slider.setAttribute('aria-valuetext', `${clock(position)} of ${clock(end)}`);
  }

  return {
    songs,
    place({ y, height }) {
      bar.style.top = `calc(env(safe-area-inset-top) + ${y}px)`;
      bar.style.setProperty('--bar-top', bar.style.top);
      bar.style.height = `${height}px`;
    },
    update({ mode, empty, instrument, position, end, on }) {
      place(position, end);
      const key = `${mode},${empty},${instrument},${on.chords},${on.beat}`;
      if (key === shown) return;
      shown = key;
      for (const [id, element] of choices) element.setAttribute('aria-pressed', String(id === instrument));
      for (const [id, element] of layers) element.setAttribute('aria-pressed', String(on[id]));
      record.setAttribute('aria-pressed', String(mode === 'record'));
      play.setAttribute('aria-label', mode === 'play' ? 'Stop' : 'Play');
      play.innerHTML = icon(mode === 'play' ? 'stop' : 'play');
      play.disabled = empty && mode !== 'play';
      clear.disabled = empty;
      if (empty) disarm();
    },
  };
}
