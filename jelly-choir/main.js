import { colors } from '../shared/colors.js';
import { createSound, renderTune, INSTRUMENTS } from '../shared/sound.js';
import { createSpud } from '../shared/spud.js';
import { fitCanvas, startLoop } from '../shared/canvas.js';
import { attachPointers } from '../shared/input.js';
import { mountButtons } from '../shared/buttons.js';
import { mountHelp } from '../shared/help.js';
import { mountShare } from '../shared/share.js';
import { HELP } from './help.js';
import { createChoir, NOTES } from './choir.js';
import { drawBlob } from './draw.js';
import { createNotes } from './notes.js';
import { createSong, tuneFile, held, pitch, MAX_SECONDS } from './song.js';
import { createComposer } from './composer.js';
import { backingEvents } from './backing.js';
import { composeLayout, drawStaff, maxScroll, noteAt, onRuler, pick, timeAt, xOf } from './staff.js';
import { mountToolbar } from './toolbar.js';
import { iconImages } from './icons.js';
import { mountLibrary } from './library.js';
import { encodeWav } from '../shared/wav.js';

const INSTRUMENT_KEY = 'cp-instrument';
const DRAG = 8; // pixels before a touch on the lines is a scroll

// Reading globalThis.localStorage can throw when storage is blocked.
let storage = null;
try { storage = globalThis.localStorage; } catch { /* no storage */ }

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sound = createSound();
const spud = createSpud({ calm });
const notes = createNotes({ calm });
const song = createSong(storage);
const composer = createComposer(song, () => backingEvents(song.notes, song.backing));
const touches = new Map(); // fingers on the lines and on the times
const icons = iconImages(INSTRUMENTS, colors.ink);
let size = { width: 0, height: 0 };
let parts;
let choir;
let time = 0;
let scroll = 0;

const now = () => performance.now() / 1000;

try {
  const saved = storage.getItem(INSTRUMENT_KEY);
  if (INSTRUMENTS.includes(saved)) composer.instrument = saved;
} catch { /* no storage */ }

// The layers under the tune. Both are on until the player switches one off.
const on = { chords: true, beat: true };
try {
  for (const id of Object.keys(on)) on[id] = storage.getItem(`cp-${id}`) !== '0';
} catch { /* no storage */ }

// Sound a note of the tune with its pitch and length.
const voiced = (entry, delay = 0) =>
  sound.playNote(pitch(entry, NOTES), { instrument: entry.inst, delay, extra: held(entry) });

// What a note looks like: a happy Spud and a flying note.
function show(index) {
  spud.react();
  notes.add(choir.blobs[index], colors.blobs[index]);
}

function onSing(index, freq) {
  sound.playNote(freq, { instrument: composer.instrument });
  show(index);
  composer.sung(index, now());
}

// Go to a time in the tune, and bring it into view.
function seek(t) {
  composer.seek(t, now());
  scroll = Math.max(0, xOf(composer.cursor, 0) - size.width / 2);
}

const toolbar = mountToolbar({
  instruments: INSTRUMENTS,
  onInstrument(id) {
    composer.instrument = id;
    try { storage.setItem(INSTRUMENT_KEY, id); } catch { /* no storage */ }
    sound.playNote(NOTES[2], { instrument: id });
  },
  onRecord() {
    if (composer.mode === 'record') return composer.stop();
    // Inside the tune a take starts at the place. If not, it goes after the end.
    if (!composer.cursor || composer.cursor >= song.end) scroll = maxScroll(song.end, size.width);
    composer.record();
  },
  onPlay() {
    if (composer.mode === 'play') return composer.stop();
    composer.play(now());
    scroll = Math.max(0, xOf(composer.cursor, 0) - size.width / 2);
  },
  onSeek: seek,
  onLayer(id) {
    on[id] = !on[id];
    try { storage.setItem(`cp-${id}`, on[id] ? '1' : '0'); } catch { /* no storage */ }
  },
  onClear() {
    composer.stop();
    song.clear();
    scroll = 0;
  },
});

const file = (name, type, data) => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
};

mountLibrary({
  button: toolbar.songs,
  notes: () => song.notes,
  onLoad(tune) {
    composer.stop();
    song.replace(tune.notes, tune.backing);
    seek(0);
  },
  onSave: () => file('tune.json', 'application/json', tuneFile(song.notes, song.backing)),
  async onDownload() {
    const rate = 44100;
    const tune = song.notes.map((entry) => (
      { t: entry.t, freq: pitch(entry, NOTES), inst: entry.inst, extra: held(entry) }));
    const under = backingEvents(song.notes, song.backing).filter((event) => on[event.layer]);
    const samples = await renderTune([...tune, ...under], { rate });
    file('tune.wav', 'audio/wav', encodeWav(samples, rate));
  },
});

const fit = fitCanvas(canvas, (width, height) => {
  size = { width, height };
  parts = composeLayout(width, height);
  toolbar.place(parts.bar);
  notes.clear();
  touches.clear();
  if (choir) choir.resize(width, parts.stage);
  else choir = createChoir({ width, height: parts.stage, onSing, calm });
});

mountButtons(sound);
// The tune stops while the player reads.
mountHelp({ ...HELP, onOpen: () => composer.stop() });
mountShare({ name: 'Jelly Choir', capture: () => [canvas], caption: 'Seven jellies, one tune' });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) composer.stop();
});

addEventListener('pointermove', (event) => {
  const box = canvas.getBoundingClientRect();
  spud.lookAt(event.clientX - box.left, event.clientY - box.top);
});

// A tap on an empty place adds a note. A tap on a note makes it longer, then removes it.
function edit({ x, y }) {
  let entry = pick(song.notes, parts.staff, x, y, scroll);
  if (entry) {
    if (!song.lengthen(entry)) return song.remove(entry);
  } else {
    entry = song.add({ t: timeAt(x, scroll), note: noteAt(parts.staff, y), inst: composer.instrument });
    if (!entry) return;
  }
  voiced(entry);
  choir.poke(entry.note);
  show(entry.note);
}

// A touch on the times moves the place, and the lines stay where they are.
const scrub = (x) => composer.seek(timeAt(x, scroll), now());

attachPointers(canvas, {
  down(p) {
    // A touch can come before the first frame, while the layout still has the old size.
    fit();
    spud.lookAt(p.x, p.y);
    if (p.y >= parts.staff.y) {
      const ruler = onRuler(parts.staff, p.y);
      touches.set(p.id, { x: p.x, scroll, dragged: false, ruler });
      if (ruler) scrub(p.x);
      return;
    }
    const { x, y, r } = choir.spud;
    if (Math.hypot(p.x - x, p.y - y) < r) spud.react();
    choir.down(p);
  },
  move(p) {
    const touch = touches.get(p.id);
    if (!touch) return choir.move(p);
    if (touch.ruler) return scrub(p.x);
    if (Math.abs(p.x - touch.x) > DRAG) touch.dragged = true;
    if (touch.dragged) {
      const limit = Math.max(touch.scroll, maxScroll(song.end, size.width));
      scroll = Math.max(0, Math.min(limit, touch.scroll + touch.x - p.x));
    }
  },
  up(p) {
    const touch = touches.get(p.id);
    if (!touch) return choir.up(p);
    touches.delete(p.id);
    if (!touch.ruler && !touch.dragged && !p.cancelled) edit(p);
  },
});

startLoop((dt) => {
  time += dt;
  const { schedule, show: due, back } = composer.tick(now());
  for (const entry of schedule) voiced(entry, entry.delay);
  for (const { freq, inst, delay, extra, layer } of back) {
    if (on[layer]) sound.playNote(freq, { instrument: inst, delay, extra, backing: true });
  }
  for (const entry of due) {
    choir.poke(entry.note);
    show(entry.note);
  }

  // The lines follow the playhead, unless a finger holds them.
  const playhead = composer.position(now());
  if (playhead !== null && !touches.size) scroll = Math.max(0, xOf(playhead, 0) - size.width / 2);

  choir.step(dt);
  spud.update(dt);
  notes.step(dt);
  toolbar.update({
    mode: composer.mode,
    empty: !song.notes.length,
    instrument: composer.instrument,
    on,
    // A take can go past the old end before the note there is added.
    position: Math.max(0, Math.min(MAX_SECONDS, playhead ?? composer.cursor)),
    end: Math.max(song.end, composer.mode === 'record' ? playhead ?? 0 : 0),
  });

  ctx.clearRect(0, 0, size.width, size.height);
  drawStaff(ctx, {
    staff: parts.staff, width: size.width, notes: song.notes, scroll, playhead, cursor: composer.cursor, icons,
  });
  spud.draw(ctx, choir.spud);
  choir.blobs.forEach((blob, i) => drawBlob(ctx, blob, colors.blobs[i], time));
  notes.draw(ctx);
});
