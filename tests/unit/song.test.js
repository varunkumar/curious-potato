import { describe, it, expect } from 'vitest';
import { createSong, parseTune, tuneFile, held, pitch, BEAT, MAX_SECONDS } from '../../jelly-choir/song.js';

function memory(seed) {
  const map = new Map(seed ? [['cp-song', seed]] : []);
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) };
}

describe('song', () => {
  it('keeps notes in time order', () => {
    const song = createSong(memory());
    song.add({ t: 2, note: 1, inst: 'sitar' });
    song.add({ t: 0.5, note: 3, inst: 'voice' });
    expect(song.notes.map((n) => n.t)).toEqual([0.5, 2]);
    expect(song.end).toBe(2);
  });

  it('removes one note, and clear removes all', () => {
    const song = createSong(memory());
    const a = song.add({ t: 0, note: 0, inst: 'voice' });
    song.add({ t: 1, note: 1, inst: 'voice' });
    song.remove(a);
    expect(song.notes.map((n) => n.note)).toEqual([1]);
    song.clear();
    expect(song.notes).toEqual([]);
    expect(song.end).toBe(0);
  });

  it('stays after a reload', () => {
    const storage = memory();
    createSong(storage).add({ t: 1.25, note: 4, inst: 'tabla' });
    expect(createSong(storage).notes).toEqual([{ t: 1.25, note: 4, inst: 'tabla' }]);
  });

  it('refuses a note outside the time limit', () => {
    const song = createSong(memory());
    expect(song.add({ t: MAX_SECONDS + 1, note: 0, inst: 'voice' })).toBeNull();
    expect(song.add({ t: -1, note: 0, inst: 'voice' })).toBeNull();
    expect(song.notes).toEqual([]);
  });

  it('ignores bad saved data and blocked storage', () => {
    expect(createSong(memory('not json')).notes).toEqual([]);
    expect(createSong(memory('{"a":1}')).notes).toEqual([]);
    expect(createSong(memory('[{"t":1,"note":9},null,{"t":"x","note":1},{"t":2,"note":2,"inst":"kazoo"}]')).notes)
      .toEqual([{ t: 2, note: 2, inst: 'voice' }]);
    const broken = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
    const song = createSong(broken);
    song.add({ t: 0, note: 0, inst: 'voice' });
    expect(song.notes).toHaveLength(1);
  });
});

describe('tune file', () => {
  const notes = [{ t: 0, note: 2, inst: 'bell' }, { t: 0.4, note: 5, inst: 'sitar' }];

  it('restores the same notes', () => {
    expect(parseTune(tuneFile(notes))).toEqual({ notes, backing: null });
  });

  it('sorts and cleans the notes', () => {
    const text = JSON.stringify({ app: 'curious-potato', version: 1, notes: [
      { t: 2, note: 1, inst: 'kazoo', extra: true }, { t: 1, note: 0, inst: 'flute' }, { t: 1, note: 40 }] });
    expect(parseTune(text).notes).toEqual([{ t: 1, note: 0, inst: 'flute' }, { t: 2, note: 1, inst: 'voice' }]);
  });

  it('refuses other files', () => {
    for (const text of ['', 'hello', 'null', '[]', '{"notes":[]}', '{"app":"curious-potato","notes":[]}',
      '{"app":"curious-potato","notes":{}}', '{"app":"other","notes":[{"t":0,"note":0}]}']) {
      expect(parseTune(text)).toBeNull();
    }
  });

  it('replaces the tune and keeps it', () => {
    const storage = memory();
    const song = createSong(storage);
    song.add({ t: 9, note: 0, inst: 'voice' });
    song.replace([...notes].reverse());
    expect(song.notes).toEqual(notes);
    expect(createSong(storage).notes).toEqual(notes);
  });
});

describe('note length', () => {
  it('keeps 2 and 3 beats, and drops other values', () => {
    const song = createSong(memory(JSON.stringify([1, 2, 3, 4, 'x'].map((beats, t) => ({ t, note: 0, inst: 'voice', beats })))));
    expect(song.notes.map((n) => n.beats)).toEqual([undefined, 2, 3, undefined, undefined]);
    expect(song.notes.map(held)).toEqual([0, BEAT, 2 * BEAT, 0, 0]);
    expect(parseTune(tuneFile(song.notes)).notes).toEqual(song.notes);
  });

  it('ends the tune when the last held note ends', () => {
    const song = createSong(memory());
    song.add({ t: 1, note: 0, inst: 'voice', beats: 3 });
    song.add({ t: 1.5, note: 1, inst: 'voice' });
    expect(song.end).toBeCloseTo(1 + 2 * BEAT);
  });

  it('gets one beat longer each time, up to 3', () => {
    const storage = memory();
    const song = createSong(storage);
    const added = song.add({ t: 0, note: 0, inst: 'voice' });
    expect(song.lengthen(added)).toBe(true);
    expect(createSong(storage).notes[0].beats).toBe(2);
    expect(song.lengthen(added)).toBe(true);
    expect(added.beats).toBe(3);
    expect(song.lengthen(added)).toBe(false);
    expect(added.beats).toBe(3);
  });
});

describe('notes between the blob pitches', () => {
  it('keeps a shift of whole semitones, up to one octave', () => {
    const song = createSong(memory(JSON.stringify([1, -12, 0, 13, 0.5, 'x'].map((shift, t) => ({ t, note: 0, inst: 'voice', shift })))));
    expect(song.notes.map((n) => n.shift)).toEqual([1, -12, undefined, undefined, undefined, undefined]);
  });

  it('moves the pitch of the blob by that shift', () => {
    const freqs = [100, 200];
    expect(pitch({ note: 1 }, freqs)).toBe(200);
    expect(pitch({ note: 0, shift: 12 }, freqs)).toBeCloseTo(200);
    expect(pitch({ note: 1, shift: -12 }, freqs)).toBeCloseTo(100);
  });
});

describe('chart of a tune', () => {
  const chart = { style: 'waltz', pickup: 1, chords: 'C:3 G:3' };
  const notes = [{ t: 0, note: 0, inst: 'voice' }];
  const memory = () => {
    const map = new Map();
    return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) };
  };

  it('goes into the tune file and comes back', () => {
    expect(parseTune(tuneFile(notes, chart))).toEqual({ notes, backing: chart });
  });

  it('stays with the tune in the browser, until the tune is cleared', () => {
    const storage = memory();
    createSong(storage).replace(notes, chart);
    const song = createSong(storage);
    expect(song.backing).toEqual(chart);
    song.clear();
    expect(song.backing).toBeNull();
    expect(createSong(storage).backing).toBeNull();
  });
});

describe('chart of an empty tune', () => {
  it('goes away with the last note', () => {
    const song = createSong(null);
    song.replace([{ t: 0, note: 0, inst: 'voice' }], { style: 'waltz', pickup: 0, chords: 'G:3' });
    song.remove(song.notes[0]);
    expect(song.backing).toBeNull();
  });
});
