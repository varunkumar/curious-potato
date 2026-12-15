// The word game on the screen: a modal panel with the letters from the basket and a timer.

import { createRound, LONGEST, SECONDS } from './words.js';
import { CONSONANTS, forms, press, units, VOWELS } from './tamil.js';

const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const CLOSE = icon('M6 6l12 12M18 6 6 18');
const DELETE = icon('M9 6h11v12H9l-6-6zM12 9l5 6m0-6-5 6');
const SEND = icon('M5 13l5 5 9-11');
const FLAG = icon('M6 21V4m0 1h11l-2.5 4L17 13H6');
const MORE = icon('M8 5v14l11-7z');
const AGAIN = icon('M19 12a7 7 0 1 1-2.5-5.4M17 3v4h-4');

const starText = (count) => '★'.repeat(count);
const SIGN = /^[\u0bbe-\u0bcd]$/; // a vowel sign or the pulli from a Tamil keyboard
const ORDER = [...VOWELS, ...CONSONANTS];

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
  let resumed = false;
  let letters = new Set();
  let lang = 'en';
  let clock = 0;

  const time = make('output', { class: 'time', 'aria-label': 'Seconds left' });
  const total = make('output', { class: 'total', 'aria-label': 'Stars' });
  const bar = make('progress', { max: SECONDS, 'aria-label': 'Time' });
  const list = make('ul', { class: 'found', 'aria-label': 'Words' });
  const entry = make('output', { class: 'entry', 'aria-label': 'Word' });
  const keys = make('div', { class: 'keys' });
  const shapes = make('div', { class: 'forms', role: 'group', 'aria-label': 'Letter forms' });
  const erase = button('Delete letter', DELETE, () => type(shorter()), 'button');
  const send = button('Submit word', SEND, submit, 'button send');
  const stop = button('End round', FLAG, () => finish(), 'button');
  const more = button('Keep going', MORE, resume, 'button more');
  const again = button('Play again', AGAIN, () => dialog.close(), 'button again');
  const close = button('Close', CLOSE, () => dialog.close(), 'button shut');

  const dialog = make('dialog', { class: 'words', 'aria-label': 'Make words' },
    make('header', {}, close, time, total), bar, list, entry, shapes, keys,
    make('footer', {}, erase, stop, send, more, again));
  document.body.append(dialog);

  // A fade shows that a scroll area has more above or below. Phones hide the scroll bar.
  function mark(area) {
    area.classList.toggle('more-up', area.scrollTop > 1);
    area.classList.toggle('more-down', area.scrollTop + area.clientHeight < area.scrollHeight - 1);
  }
  const areas = new ResizeObserver((entries) => entries.forEach(({ target }) => mark(target)));
  for (const area of [list, keys]) {
    area.addEventListener('scroll', () => mark(area), { passive: true });
    areas.observe(area);
  }

  const parts = () => (lang === 'ta' ? units(word) ?? [] : [...word]);
  const shorter = () => parts().slice(0, -1).join('');

  function type(next) {
    word = lang === 'ta' ? (units(next) ?? []).slice(0, LONGEST).join('') : next.slice(0, LONGEST);
    entry.textContent = lang === 'ta' ? word : word.toUpperCase();
    entry.classList.remove('bad');
    showForms();
  }

  // The key of a letter on the screen or on the keyboard.
  const add = (letter) => type(lang === 'ta' ? press(parts(), letter).join('') : word + letter);

  // The forms of the last consonant. A tap on one changes the last letter.
  function showForms() {
    const base = parts().at(-1)?.[0];
    const show = lang === 'ta' && CONSONANTS.includes(base);
    shapes.classList.toggle('idle', !show);
    if (shapes.dataset.base === (show ? base : '')) return;
    shapes.dataset.base = show ? base : '';
    shapes.replaceChildren(...(show ? forms(base) : []).map((form) =>
      button(form, form, () => type(shorter() + form))));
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
    list.scrollTop = 0; // shows the new word
    mark(list);
    for (let i = 0; i < result.stars; i++) {
      setTimeout(() => sound.playNote(523.25 * 1.19 ** i, { instrument: 'bell' }), i * 110);
    }
    type('');
  }

  function tick() {
    const left = round.left(performance.now());
    time.textContent = left;
    bar.value = left;
    if (!left) finish(true);
  }

  // When the time is up, the player can keep going once. The round then has no time limit.
  function finish(timeUp = false) {
    if (over) return;
    over = true;
    clearInterval(clock);
    dialog.classList.add('over');
    dialog.classList.toggle('late', timeUp && !resumed);
    (timeUp && !resumed ? more : again).focus();
  }

  function resume() {
    resumed = true;
    over = false;
    round.resume();
    dialog.classList.remove('over', 'late');
    dialog.classList.add('free');
    type('');
  }

  dialog.addEventListener('keydown', (event) => {
    if (over || event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (letters.has(key) || (lang === 'ta' && SIGN.test(key))) add(key);
    else if (key === 'backspace') type(shorter());
    else if (key === 'enter') submit();
    else return;
    event.preventDefault(); // Enter must not also press the button that has the focus
  });

  dialog.addEventListener('close', () => {
    clearInterval(clock);
    onEnd(over);
  });

  function open(words, basket, language) {
    lang = language;
    letters = new Set(basket);
    round = createRound({ words, letters, lang, now: performance.now() });
    for (const element of [list, entry, keys, shapes]) element.lang = lang;
    shapes.hidden = lang !== 'ta';
    over = false;
    resumed = false;
    dialog.classList.remove('over', 'late', 'free');
    list.replaceChildren();
    total.textContent = '★ 0';
    type('');
    const sorted = [...letters].sort(lang === 'ta' ? (a, b) => ORDER.indexOf(a) - ORDER.indexOf(b) : undefined);
    keys.replaceChildren(...sorted.map((letter) =>
      button(letter.toUpperCase(), letter.toUpperCase(), () => add(letter))));
    dialog.showModal();
    tick();
    clock = setInterval(tick, 200);
  }

  return { open, get isOpen() { return dialog.open; } };
}
