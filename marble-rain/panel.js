// The word game on the screen: a modal panel with the letters from the basket and a timer.

import { createRound, LONGEST, SECONDS } from './words.js';

const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const CLOSE = icon('M6 6l12 12M18 6 6 18');
const DELETE = icon('M9 6h11v12H9l-6-6zM12 9l5 6m0-6-5 6');
const SEND = icon('M5 13l5 5 9-11');
const FLAG = icon('M6 21V4m0 1h11l-2.5 4L17 13H6');
const AGAIN = icon('M19 12a7 7 0 1 1-2.5-5.4M17 3v4h-4');

const starText = (count) => '★'.repeat(count);

function make(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) element.setAttribute(name, value);
  element.append(...children);
  return element;
}

function button(label, html, onClick, className = 'key') {
  const element = make('button', { type: 'button', class: className, 'aria-label': label });
  element.innerHTML = html;
  element.addEventListener('click', onClick);
  return element;
}

// `onEnd` runs when the panel closes. `finished` is true after a round that reached its end.
export function createPanel({ sound, onEnd }) {
  let round = null;
  let word = '';
  let over = false;
  let letters = new Set();
  let clock = 0;

  const time = make('output', { class: 'time', 'aria-label': 'Seconds left' });
  const total = make('output', { class: 'total', 'aria-label': 'Stars' });
  const bar = make('progress', { max: SECONDS, 'aria-label': 'Time' });
  const list = make('ul', { class: 'found', 'aria-label': 'Words' });
  const entry = make('output', { class: 'entry', 'aria-label': 'Word' });
  const keys = make('div', { class: 'keys' });
  const erase = button('Delete letter', DELETE, () => type(word.slice(0, -1)), 'button');
  const send = button('Submit word', SEND, submit, 'button send');
  const stop = button('End round', FLAG, finish, 'button');
  const again = button('Play again', AGAIN, () => dialog.close(), 'button again');
  const close = button('Close', CLOSE, () => dialog.close(), 'button shut');

  const dialog = make('dialog', { class: 'words', 'aria-label': 'Make words' },
    make('header', {}, close, time, total), bar, list, entry, keys,
    make('footer', {}, erase, stop, send, again));
  document.body.append(dialog);

  function type(next) {
    word = next.slice(0, LONGEST);
    entry.textContent = word.toUpperCase();
    entry.classList.remove('bad');
  }

  function submit() {
    if (over || !word) return;
    const result = round.add(word, performance.now());
    if (!result.ok) {
      entry.classList.remove('bad');
      void entry.offsetWidth; // starts the shake again
      entry.classList.add('bad');
      sound.playNote(196, { instrument: 'tabla' });
      return;
    }
    list.prepend(make('li', {}, make('b', {}, word), make('span', { 'aria-label': `${result.stars} stars` }, starText(result.stars))));
    total.textContent = `★ ${round.total}`;
    for (let i = 0; i < result.stars; i++) {
      setTimeout(() => sound.playNote(523.25 * 1.19 ** i, { instrument: 'bell' }), i * 110);
    }
    type('');
  }

  function tick() {
    const left = round.left(performance.now());
    time.textContent = left;
    bar.value = left;
    if (!left) finish();
  }

  function finish() {
    if (over) return;
    over = true;
    clearInterval(clock);
    dialog.classList.add('over');
    again.focus();
  }

  dialog.addEventListener('keydown', (event) => {
    if (over || event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (letters.has(key)) type(word + key);
    else if (key === 'backspace') type(word.slice(0, -1));
    else if (key === 'enter') submit();
    else return;
    event.preventDefault(); // Enter must not also press the button that has the focus
  });

  dialog.addEventListener('close', () => {
    clearInterval(clock);
    onEnd(over);
  });

  function open(words, basket) {
    letters = new Set(basket);
    round = createRound({ words, letters, now: performance.now() });
    over = false;
    dialog.classList.remove('over');
    list.replaceChildren();
    total.textContent = '★ 0';
    type('');
    keys.replaceChildren(...[...letters].sort().map((letter) =>
      button(letter.toUpperCase(), letter.toUpperCase(), () => type(word + letter))));
    dialog.showModal();
    tick();
    clock = setInterval(tick, 200);
  }

  return { open, get isOpen() { return dialog.open; } };
}
