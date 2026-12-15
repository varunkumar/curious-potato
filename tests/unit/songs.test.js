import { readdirSync, readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { parseTune, BEAT } from '../../jelly-choir/song.js';
import { SONGS } from '../../jelly-choir/songs.js';

const folder = new URL('../../public/songs/', import.meta.url);
const read = (id) => readFileSync(new URL(`${id}.json`, folder), 'utf8');

describe('built-in songs', () => {
  it('lists each file once', () => {
    expect(readdirSync(folder).sort()).toEqual(SONGS.map((s) => `${s.id}.json`).sort());
  });

  it.each(SONGS.map((s) => [s.id]))('%s restores all its notes', (id) => {
    const { notes, backing } = parseTune(read(id));
    expect(backing).toEqual(JSON.parse(read(id)).backing); // a chart that the app can read
    expect(notes).toHaveLength(JSON.parse(read(id)).notes.length);
    expect(notes.length).toBeGreaterThan(10);
  });

  it('has the tune of Happy Birthday', () => {
    const SCALE = [0, 2, 4, 7, 9, 12, 14]; // the blobs, in semitones above C
    const semitones = parseTune(read('happy-birthday')).notes.map((n) => SCALE[n.note] + (n.shift ?? 0));
    // C C D C F E, C C D C G F, C C C' A F E D, Bb Bb A F G F
    expect(semitones).toEqual([0, 0, 2, 0, 5, 4, 0, 0, 2, 0, 7, 5, 0, 0, 12, 9, 5, 4, 2, 10, 10, 9, 5, 7, 5]);
  });

  it('holds some notes for 2 or 3 beats', () => {
    const beats = new Set(SONGS.flatMap((s) => parseTune(read(s.id)).notes.map((n) => n.beats)));
    expect(beats).toEqual(new Set([undefined, 2, 3]));
  });
});

describe('charts', () => {
  const beats = (chords) => chords.split(' ').reduce((sum, word) => sum + Number(word.split(':')[1]), 0);

  it.each(SONGS.filter((s) => s.id !== 'mohanam').map((s) => [s.id]))('%s has chords for all of its length', (id) => {
    const { notes, backing } = parseTune(read(id));
    expect(beats(backing.chords) + backing.pickup).toBeGreaterThan(notes.at(-1).t / BEAT);
    // The chart is made of full bars.
    expect(beats(backing.chords) % (backing.style === 'waltz' ? 3 : 4)).toBe(0);
  });

  it('uses a waltz for Happy Birthday and a drone for Mohanam', () => {
    expect(parseTune(read('happy-birthday')).backing).toMatchObject({ style: 'waltz', pickup: 1 });
    expect(parseTune(read('mohanam')).backing.style).toBe('raga');
  });
});
