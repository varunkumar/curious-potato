// The rules of Rungs: a graph of words that differ by one letter, and puzzles on it. No DOM.

export const LEVELS = {
  easy: { letters: [3], min: 2, max: 5 },
  medium: { letters: [4], min: 3, max: 8 },
  hard: { letters: [5, 6], min: 4, max: 10 },
};
export const FIRST = { start: 'soft', target: 'hard' };

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';
const holes = (word) => [...word].map((_, i) => word.slice(0, i) + '_' + word.slice(i + 1));

export function createGraph(words) {
  const set = new Set(words);
  const buckets = new Map();
  for (const word of words) {
    for (const hole of holes(word)) {
      if (!buckets.has(hole)) buckets.set(hole, []);
      buckets.get(hole).push(word);
    }
  }
  const neighbors = (word) => holes(word).flatMap((hole) => buckets.get(hole) ?? []).filter((other) => other !== word);
  const choices = (word, index) => [...ALPHABET]
    .filter((c) => c !== word[index] && set.has(word.slice(0, index) + c + word.slice(index + 1)));
  return { words, has: (word) => set.has(word), neighbors, choices };
}

// Returns a Map of word to the number of steps from `from`. It stops at `limit` steps when given.
export function distances(graph, from, limit = Infinity) {
  const dist = new Map([[from, 0]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const word = queue[head];
    if (dist.get(word) >= limit) continue;
    for (const next of graph.neighbors(word)) {
      if (!dist.has(next)) { dist.set(next, dist.get(word) + 1); queue.push(next); }
    }
  }
  return dist;
}

export function shortestPath(graph, from, to) {
  if (from === to) return [from];
  const back = new Map([[from, null]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    for (const next of graph.neighbors(queue[head])) {
      if (back.has(next)) continue;
      back.set(next, queue[head]);
      if (next === to) {
        const path = [];
        for (let word = to; word !== null; word = back.get(word)) path.unshift(word);
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

// The next word on a shortest path from the last word of `path`. Null at the target or with no way.
export function hint(graph, path, target) {
  const last = path.at(-1);
  if (last === target) return null;
  const rest = shortestPath(graph, last, target);
  return rest ? rest[1] : null;
}

export const trimTo = (path, index) => path.slice(0, index + 1);

export const matches = (word, target) => [...word].map((c, i) => c === target[i]);

// mulberry32: a small random function with a seed.
function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mix = (n) => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; return Math.imul(h, 0xc2b2ae35) >>> 0; };

export function dailySeed(date, level) {
  const day = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  return mix(day * 3 + Object.keys(LEVELS).indexOf(level));
}

// Returns { start, target, par }. `par` is a shortest path. One seed always gives one puzzle.
export function makePuzzle(graph, level, seed) {
  const { letters, min, max } = LEVELS[level];
  const rand = random(mix(seed));
  const pool = graph.words.filter((word) => letters.includes(word.length) && graph.neighbors(word).length > 0);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const steps = min + Math.floor(rand() * (max - min + 1));
  for (let tries = 0; tries < 400; tries++) {
    const start = pick(pool);
    const dist = distances(graph, start, max);
    // Aim at `steps`. A start with no word at that depth tries a shorter depth, down to `min`.
    for (let want = steps; want >= min; want--) {
      const ends = [...dist].filter(([, d]) => d === want).map(([word]) => word);
      if (ends.length) {
        const target = pick(ends);
        return { start, target, par: shortestPath(graph, start, target) };
      }
    }
  }
  throw new Error(`No puzzle for ${level}`);
}
