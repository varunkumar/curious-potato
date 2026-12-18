import { describe, expect, it } from 'vitest';
import { defaultState, loadState, saveState } from '../../rungs/store.js';

const fake = (initial = {}) => {
  const data = { ...initial };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};
const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } };

describe('rungs store', () => {
  it('starts with soft in the medium level', () => {
    expect(defaultState()).toMatchObject({ level: 'medium', mode: 'first', seed: 0, path: ['soft'] });
  });
  it('saves and loads a state', () => {
    const storage = fake();
    const state = { level: 'hard', mode: 'random', seed: 77, path: ['plant', 'plank'], day: '2026-12-18' };
    saveState(storage, state);
    expect(loadState(storage)).toEqual(state);
  });
  it('gives the default state for a missing key, bad JSON or bad fields', () => {
    expect(loadState(fake())).toEqual(defaultState());
    expect(loadState(fake({ 'rungs-v1': '{nope' }))).toEqual(defaultState());
    expect(loadState(fake({ 'rungs-v1': JSON.stringify({ level: 'x', mode: 'first', seed: 0, path: ['a'], day: '' }) }))).toEqual(defaultState());
    expect(loadState(fake({ 'rungs-v1': JSON.stringify({ level: 'easy', mode: 'first', seed: 0, path: [1], day: '' }) }))).toEqual(defaultState());
    expect(loadState(fake({ 'rungs-v1': JSON.stringify({ level: 'easy', mode: 'first', seed: 0, path: [], day: '' }) }))).toEqual(defaultState());
  });
  it('does not throw when storage fails or is missing', () => {
    expect(loadState(broken)).toEqual(defaultState());
    expect(() => saveState(broken, defaultState())).not.toThrow();
    expect(loadState(undefined)).toEqual(defaultState());
    expect(() => saveState(undefined, defaultState())).not.toThrow();
  });
});
