// The tune: notes in time order, kept in the browser.
import { INSTRUMENTS } from '../shared/sound.js';
import { cleanBacking } from './backing.js';

const KEY = 'cp-song';
const CHART_KEY = 'cp-backing';
export const MAX_SECONDS = 60;
export const BEAT = 0.4; // seconds
const MAX_NOTES = 300;

// The seconds that a note sounds after its first beat.
export const held = (entry) => ((entry.beats ?? 1) - 1) * BEAT;
export const pitch = (entry, freqs) => freqs[entry.note] * 2 ** ((entry.shift ?? 0) / 12);

const valid = (n) => n && Number.isFinite(n.t) && n.t >= 0 && n.t <= MAX_SECONDS
  && Number.isInteger(n.note) && n.note >= 0 && n.note < 7;
const instrument = (id) => (INSTRUMENTS.includes(id) ? id : INSTRUMENTS[0]);
// A note can hold for 2 or 3 beats, and can be some semitones away from its blob.
const note = ({ t, note, inst, beats, shift }) => ({
  t,
  note,
  inst: instrument(inst),
  ...((beats === 2 || beats === 3) && { beats }),
  ...(Number.isInteger(shift) && shift && Math.abs(shift) <= 12 && { shift }),
});
const clean = (list) => list.filter(valid).slice(0, MAX_NOTES).map(note).sort((a, b) => a.t - b.t);

// A tune as a file, to keep or to share.
const APP = 'curious-potato';
export const tuneFile = (notes, backing) =>
  JSON.stringify({ app: APP, version: 1, notes, ...(backing && { backing }) });

export function parseTune(text) {
  try {
    const { app, notes, backing } = JSON.parse(text);
    const list = app === APP ? clean(notes) : [];
    return list.length ? { notes: list, backing: cleanBacking(backing) } : null;
  } catch {
    return null;
  }
}

export function createSong(storage) {
  let notes = [];
  try {
    notes = clean(JSON.parse(storage.getItem(KEY)));
  } catch { /* no storage, or nothing usable in it */ }
  let backing = null; // the chart of a tune that was loaded
  try {
    backing = cleanBacking(JSON.parse(storage.getItem(CHART_KEY)));
  } catch { /* no storage, or nothing usable in it */ }

  const save = () => {
    try {
      storage.setItem(KEY, JSON.stringify(notes));
      storage.setItem(CHART_KEY, JSON.stringify(backing));
    } catch { /* no storage */ }
  };

  return {
    get notes() { return notes; },
    get backing() { return backing; },
    get end() { return notes.reduce((end, entry) => Math.max(end, entry.t + held(entry)), 0); },
    add(entry) {
      if (!valid(entry) || notes.length >= MAX_NOTES) return null;
      const added = note(entry);
      notes.push(added);
      notes.sort((a, b) => a.t - b.t);
      save();
      return added;
    },
    replace(list, chart = null) {
      notes = clean(list);
      backing = cleanBacking(chart);
      save();
    },
    // One beat more. A note that has 3 beats cannot get longer.
    lengthen(entry) {
      const beats = (entry.beats ?? 1) + 1;
      if (beats > 3) return false;
      entry.beats = beats;
      save();
      return true;
    },
    remove(entry) {
      notes = notes.filter((n) => n !== entry);
      if (!notes.length) backing = null;
      save();
    },
    clear() {
      notes = [];
      backing = null;
      save();
    },
  };
}
