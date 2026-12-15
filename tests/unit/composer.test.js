import { describe, it, expect } from 'vitest';
import { createSong, MAX_SECONDS } from '../../jelly-choir/song.js';
import { createComposer } from '../../jelly-choir/composer.js';

const setup = () => {
  const song = createSong(null);
  return { song, composer: createComposer(song) };
};
const times = (song) => song.notes.map((n) => +n.t.toFixed(3));

// Run playback in frames, and note when each sound is asked for and when it shows.
function play(composer, from, seconds) {
  const sounds = [];
  const shows = [];
  for (let i = 0; i <= seconds * 60; i++) {
    const now = from + i / 60;
    const { schedule, show } = composer.tick(now);
    for (const s of schedule) sounds.push({ note: s.note, inst: s.inst, at: now + s.delay - from });
    for (const s of show) shows.push({ note: s.note, at: now - from });
  }
  return { sounds, shows };
}

describe('composer', () => {
  it('records nothing until record is on', () => {
    const { song, composer } = setup();
    composer.sung(0, 1);
    expect(song.notes).toEqual([]);
  });

  it('records the pauses between notes, from the first note', () => {
    const { song, composer } = setup();
    composer.record(10);
    composer.sung(0, 13);
    composer.sung(2, 13.25);
    composer.instrument = 'sitar';
    composer.sung(4, 15);
    expect(times(song)).toEqual([0, 0.25, 2]);
    expect(song.notes[2].inst).toBe('sitar');
  });

  it('adds a second take after the end of the tune', () => {
    const { song, composer } = setup();
    composer.record(0);
    composer.sung(0, 1);
    composer.sung(1, 2);
    composer.stop();
    composer.record(50);
    composer.sung(2, 80);
    composer.sung(3, 80.5);
    expect(times(song)).toEqual([0, 1, 1.5, 2]);
  });

  it('stops recording at the time limit', () => {
    const { composer } = setup();
    composer.record(0);
    composer.sung(0, 0);
    composer.sung(1, MAX_SECONDS + 1);
    expect(composer.mode).toBe('idle');
    composer.record(0);
    composer.sung(0, 0);
    composer.tick(MAX_SECONDS + 1);
    expect(composer.mode).toBe('idle');
  });

  it('replays each note at its time', () => {
    const { song, composer } = setup();
    song.add({ t: 0, note: 0, inst: 'voice' });
    song.add({ t: 0.5, note: 1, inst: 'bell' });
    song.add({ t: 2, note: 2, inst: 'tabla' });
    composer.play(100);
    const { sounds, shows } = play(composer, 100, 3.5);
    expect(sounds.map((s) => s.inst)).toEqual(['voice', 'bell', 'tabla']);
    sounds.forEach((s, i) => expect(s.at).toBeCloseTo([0, 0.5, 2][i], 3));
    shows.forEach((s, i) => expect(Math.abs(s.at - [0, 0.5, 2][i])).toBeLessThan(0.02));
    expect(composer.mode).toBe('idle');
  });

  it('does not record the replay, and does not play an empty tune', () => {
    const { song, composer } = setup();
    composer.play(0);
    expect(composer.mode).toBe('idle');
    song.add({ t: 0, note: 0, inst: 'voice' });
    composer.play(0);
    composer.sung(3, 0.1);
    expect(song.notes).toHaveLength(1);
  });

  it('stops after a long gap between frames, such as a hidden tab', () => {
    const { song, composer } = setup();
    song.add({ t: 0, note: 0, inst: 'voice' });
    song.add({ t: 5, note: 1, inst: 'voice' });
    composer.play(0);
    composer.tick(0.016);
    expect(composer.tick(30)).toMatchObject({ schedule: [], show: [] });
    expect(composer.mode).toBe('idle');
  });
});

describe('seek', () => {
  const tune = () => {
    const { song, composer } = setup();
    for (const [t, note] of [[0, 0], [1, 1], [2, 2], [3, 3]]) song.add({ t, note, inst: 'voice' });
    return { song, composer };
  };

  it('plays from the place you seek to', () => {
    const { composer } = tune();
    composer.seek(2, 0);
    expect(composer.cursor).toBe(2);
    composer.play(10);
    const { sounds } = play(composer, 10, 2.5);
    expect(sounds.map((s) => s.note)).toEqual([2, 3]);
    sounds.forEach((s, i) => expect(s.at).toBeCloseTo([0, 1][i], 3));
  });

  it('stays inside the tune', () => {
    const { composer } = tune();
    composer.seek(-4, 0);
    expect(composer.cursor).toBe(0);
    composer.seek(99, 0);
    expect(composer.cursor).toBe(3);
  });

  it('jumps while it plays', () => {
    const { composer } = tune();
    composer.play(0);
    composer.tick(0.1);
    composer.seek(3, 0.2);
    expect(composer.mode).toBe('play');
    expect(composer.position(0.2)).toBeCloseTo(3);
    expect(composer.tick(0.2).schedule.map((s) => s.note)).toEqual([3]);
  });

  it('keeps the place on stop, and goes back to the start at the end', () => {
    const { composer } = tune();
    composer.play(0);
    play(composer, 0, 1.5);
    composer.stop();
    expect(composer.cursor).toBeCloseTo(1.5);
    composer.play(20);
    play(composer, 20, 3);
    expect(composer.mode).toBe('idle');
    expect(composer.cursor).toBe(0);
  });

  it('plays from the start when the place is at the end', () => {
    const { composer } = tune();
    composer.seek(3, 0);
    composer.play(0);
    expect(composer.position(0)).toBe(0);
  });

  it('records from the place you seek to, and keeps the old notes', () => {
    const { song, composer } = tune();
    composer.seek(1.5, 0);
    composer.record();
    composer.sung(5, 30);
    composer.sung(6, 30.25);
    expect(times(song)).toEqual([0, 1, 1.5, 1.75, 2, 3]);
  });

  it('keeps the place inside a tune that got shorter', () => {
    const { song, composer } = tune();
    composer.seek(3, 0);
    song.clear();
    expect(composer.cursor).toBe(0);
  });
});

describe('backing', () => {
  const setupWith = () => {
    const song = createSong(null);
    song.add({ t: 0, note: 0, inst: 'voice' });
    song.add({ t: 2, note: 1, inst: 'voice' });
    const events = [0, 1, 2].map((t) => ({ t, inst: 'kick', layer: 'beat' }));
    return createComposer(song, () => events);
  };
  const run = (composer, seconds) => {
    const at = [];
    for (let i = 0; i <= seconds * 60; i++) {
      for (const e of composer.tick(i / 60).back) at.push(i / 60 + e.delay);
    }
    return at;
  };

  it('asks for each backing sound at its time, during play only', () => {
    const composer = setupWith();
    expect(composer.tick(0).back).toEqual([]);
    composer.play(0);
    const at = run(composer, 3);
    expect(at).toHaveLength(3);
    at.forEach((t, i) => expect(t).toBeCloseTo(i, 3));
  });

  it('starts the backing from the place you seek to', () => {
    const composer = setupWith();
    composer.seek(1, 0);
    composer.play(0);
    expect(run(composer, 2)).toHaveLength(2);
  });
});
