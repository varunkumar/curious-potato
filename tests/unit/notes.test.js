import { describe, it, expect } from 'vitest';
import { createNotes } from '../../jelly-choir/notes.js';

const blob = { x: 200, y: 500, r: 60 };
const run = (notes, seconds) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) notes.step(1 / 60);
};

describe('flying notes', () => {
  it('starts at the top of the blob, fully visible', () => {
    const notes = createNotes();
    notes.add(blob, '#f00');
    expect(notes.list).toHaveLength(1);
    expect(notes.list[0]).toMatchObject({ x: 200, y: 440, alpha: 1, color: '#f00' });
  });

  it('moves up and fades as it goes', () => {
    const notes = createNotes();
    notes.add(blob, '#f00');
    run(notes, 0.5);
    const first = { ...notes.list[0] };
    run(notes, 0.5);
    const second = notes.list[0];
    expect(first.y).toBeLessThan(440);
    expect(second.y).toBeLessThan(first.y);
    expect(first.alpha).toBeLessThan(1);
    expect(second.alpha).toBeLessThan(first.alpha);
  });

  it('reaches the top of the screen as it disappears', () => {
    const notes = createNotes();
    notes.add(blob, '#f00');
    let last;
    while (notes.list.length) {
      last = { ...notes.list[0] };
      notes.step(1 / 60);
    }
    expect(last.y).toBeLessThan(15);
    expect(last.alpha).toBeLessThan(0.1);
  });

  it('sways, but not with reduced motion', () => {
    const lively = createNotes();
    const calm = createNotes({ calm: true });
    lively.add(blob, '#f00');
    calm.add(blob, '#f00');
    run(lively, 0.4);
    run(calm, 0.4);
    expect(lively.list[0].x).not.toBeCloseTo(200);
    expect(calm.list[0].x).toBe(200);
  });

  it('keeps a limited number, and clear removes all', () => {
    const notes = createNotes();
    for (let i = 0; i < 100; i++) notes.add(blob, '#f00');
    expect(notes.list).toHaveLength(40);
    notes.clear();
    expect(notes.list).toHaveLength(0);
  });
});
