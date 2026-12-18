// Saves the progress of Rungs in localStorage. A failed read or write is ignored.
import { LEVELS } from './ladder.js';

const KEY = 'rungs-v1';
const MODES = ['first', 'daily', 'random'];

export const defaultState = () => ({ level: 'medium', mode: 'first', seed: 0, path: ['soft'], day: '' });

const valid = (s) => s && typeof s === 'object'
  && s.level in LEVELS && MODES.includes(s.mode)
  && Number.isFinite(s.seed) && typeof s.day === 'string'
  && Array.isArray(s.path) && s.path.length > 0 && s.path.every((w) => typeof w === 'string' && /^[a-z]{3,6}$/.test(w));

export function loadState(storage) {
  try {
    const state = JSON.parse(storage.getItem(KEY));
    return valid(state) ? { level: state.level, mode: state.mode, seed: state.seed, path: state.path, day: state.day } : defaultState();
  } catch {
    return defaultState();
  }
}

export function saveState(storage, state) {
  try { storage.setItem(KEY, JSON.stringify(state)); } catch { /* storage is full or blocked */ }
}
