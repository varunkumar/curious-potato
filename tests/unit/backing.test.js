import { describe, it, expect } from 'vitest';
import { backingEvents, cleanBacking, autoChords } from '../../jelly-choir/backing.js';
import { BEAT } from '../../jelly-choir/song.js';

const beat = (t) => +(t / BEAT).toFixed(2);
const note = (b, n, extra = {}) => ({ t: b * BEAT, note: n, inst: 'piano', ...extra });
const of = (events, inst) => events.filter((e) => e.inst === inst);
const pitchClass = (freq) => ((Math.round(12 * Math.log2(freq / 261.6256)) % 12) + 12) % 12;
const eight = [0, 1, 2, 3, 4, 5, 6, 7].map((b) => note(b, 0));

describe('cleanBacking', () => {
  it('keeps a good chart', () => {
    const chart = { style: 'waltz', pickup: 1, chords: 'C:3 G:3' };
    expect(cleanBacking(chart)).toEqual(chart);
    expect(cleanBacking({ style: 'raga' })).toEqual({ style: 'raga', pickup: 0, chords: '' });
  });

  it('drops a chart that it cannot read', () => {
    for (const bad of [null, 'x', { style: 'jazz' }, { style: 'pop', chords: 'H:4' }, { style: 'pop', chords: 'C:0' },
      { style: 'pop', chords: 'C:999' }, { style: 'pop', chords: 5 }]) {
      expect(cleanBacking(bad)).toBeNull();
    }
    expect(cleanBacking({ style: 'pop', pickup: 99, chords: 'C:4' }).pickup).toBe(0);
  });
});

describe('autoChords', () => {
  it('selects a chord that fits the notes of each bar', () => {
    // Blobs: 0 C, 1 D, 2 E, 3 G, 4 A, 5 C, 6 D
    const notes = [note(0, 0), note(1, 2), note(2, 3), note(4, 3), note(5, 1), note(6, 3), note(8, 0)];
    expect(autoChords(notes)).toBe('C:4 G:4 C:4');
  });

  it('counts a shifted note, and repeats the chord over an empty bar', () => {
    const notes = [note(0, 2, { shift: 1 }), note(1, 4), note(2, 5), note(8, 0)];
    expect(autoChords(notes)).toBe('F:4 F:4 C:4');
  });
});

describe('backingEvents', () => {
  it('is empty for an empty tune', () => {
    expect(backingEvents([], null)).toEqual([]);
  });

  it('gives a kick on 1 and 3, a snare on 2 and 4, and a hi-hat on each half beat', () => {
    const events = backingEvents(eight, { style: 'pop', pickup: 0, chords: 'C:8' });
    expect(of(events, 'kick').map((e) => beat(e.t))).toEqual([0, 2, 4, 6]);
    expect(of(events, 'snare').map((e) => beat(e.t))).toEqual([1, 3, 5, 7]);
    expect(of(events, 'hat')).toHaveLength(15); // nothing after the last note
    expect(events.filter((e) => e.layer === 'beat').map((e) => e.inst).sort())
      .toEqual([...'kick '.repeat(4).trim().split(' '), ...Array(4).fill('snare'), ...Array(15).fill('hat')].sort());
  });

  it('plays the chords of the chart on strings, guitar and bass', () => {
    const events = backingEvents(eight, { style: 'pop', pickup: 0, chords: 'C:4 G:4' });
    const at = (b) => of(events, 'strings').filter((e) => beat(e.t) === b).map((e) => pitchClass(e.freq));
    expect(at(0)).toEqual([0, 4, 7]);
    expect(at(4)).toEqual([7, 11, 2]);
    expect(of(events, 'guitar').length).toBeGreaterThan(0);
    expect(of(events, 'bass').map((e) => pitchClass(e.freq))).toEqual([0, 7, 7, 2]); // root and fifth
    expect(events.every((e) => e.layer === 'chords' || e.layer === 'beat')).toBe(true);
  });

  it('starts after the pickup, and counts 3 beats for a waltz', () => {
    const events = backingEvents([0, 1, 2, 3, 4, 5, 6].map((b) => note(b, 0)), { style: 'waltz', pickup: 1, chords: 'C:3 G:3' });
    expect(of(events, 'kick').map((e) => beat(e.t))).toEqual([1, 4]);
    expect(Math.min(...events.map((e) => beat(e.t)))).toBe(1);
  });

  it('adds chords when the tune is longer than the chart', () => {
    const notes = [...eight, note(8, 3), note(9, 1)];
    const events = backingEvents(notes, { style: 'pop', pickup: 0, chords: 'C:8' });
    expect(of(events, 'strings').filter((e) => beat(e.t) === 8).map((e) => pitchClass(e.freq))).toEqual([7, 11, 2]);
  });

  it('gives a drone and tabla for a raga, with no chords', () => {
    const events = backingEvents(eight, { style: 'raga', pickup: 0, chords: '' });
    expect(new Set(events.map((e) => e.inst))).toEqual(new Set(['tanpura', 'tabla']));
    expect(new Set(of(events, 'tanpura').map((e) => pitchClass(e.freq)))).toEqual(new Set([0, 7]));
    expect(of(events, 'tanpura').every((e) => e.layer === 'chords')).toBe(true);
    expect(of(events, 'tabla').every((e) => e.layer === 'beat')).toBe(true);
  });

  it('is in time order, and starts at the first note of a tune with no chart', () => {
    const events = backingEvents([note(2.5, 0), note(5, 3)], null);
    const times = events.map((e) => e.t);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(beat(times[0])).toBe(2.5);
  });
});
