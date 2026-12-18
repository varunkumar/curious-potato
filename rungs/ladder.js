// The rules of Rungs: a graph of words that differ by one letter, and puzzles on it. No DOM.

export const LEVELS = {
  easy: { letters: [3], min: 2, max: 5 },
  medium: { letters: [4], min: 3, max: 8 },
  hard: { letters: [5, 6], min: 4, max: 10 },
};
export const FIRST = { start: 'soft', target: 'hard' };

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';
const holes = (word) => [...word].map((_, i) => word.slice(0, i) + '_' + word.slice(i + 1));

// `common` is the words that a puzzle may start and end on. The other words are valid steps.
export function createGraph(words, common = words) {
  const set = new Set(words);
  const everyday = new Set(common);
  const buckets = new Map();
  for (const word of words) {
    for (const hole of holes(word)) {
      if (!buckets.has(hole)) buckets.set(hole, []);
      buckets.get(hole).push(word);
    }
  }
  const neighbors = (word) => holes(word).flatMap((hole) => buckets.get(hole) ?? []).filter((other) => other !== word);
  // `blocked` is a Set of words that cannot be used, such as the words of the path.
  const choices = (word, index, blocked = new Set()) => [...ALPHABET]
    .filter((c) => c !== word[index] && set.has(word.slice(0, index) + c + word.slice(index + 1))
      && !blocked.has(word.slice(0, index) + c + word.slice(index + 1)));
  return { words, common, has: (word) => set.has(word), isCommon: (word) => everyday.has(word), neighbors, choices };
}

// Returns a Map of word to the number of steps from `from`. It stops at `limit` steps when given.
// A word in `blocked` is not used, except `from`.
export function distances(graph, from, limit = Infinity, blocked = new Set()) {
  const dist = new Map([[from, 0]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const word = queue[head];
    if (dist.get(word) >= limit) continue;
    for (const next of graph.neighbors(word)) {
      if (!dist.has(next) && !blocked.has(next)) { dist.set(next, dist.get(word) + 1); queue.push(next); }
    }
  }
  return dist;
}

// A shortest path from `from` to `to`, with both ends. It never uses a word of `blocked`.
// When many paths are shortest, it prefers common words. It returns null when no path exists.
export function shortestPath(graph, from, to, blocked = new Set()) {
  if (from === to) return [from];
  const dist = distances(graph, to, Infinity, new Set([...blocked].filter((word) => word !== from)));
  if (!dist.has(from)) return null;
  const path = [from];
  while (path.at(-1) !== to) {
    const next = graph.neighbors(path.at(-1)).filter((word) => dist.get(word) === dist.get(path.at(-1)) - 1);
    path.push(next.find((word) => graph.isCommon(word)) ?? next[0]);
  }
  return path;
}

// The next word on a shortest path from the last word of `path`, with no word of the path.
// Null at the target, or when no new word leads there.
export function hint(graph, path, target) {
  const last = path.at(-1);
  if (last === target) return null;
  const rest = shortestPath(graph, last, target, new Set(path));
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
  const pool = graph.common.filter((word) => letters.includes(word.length) && graph.neighbors(word).length > 0);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const steps = min + Math.floor(rand() * (max - min + 1));
  for (let tries = 0; tries < 400; tries++) {
    const start = pick(pool);
    const dist = distances(graph, start, max);
    // Aim at `steps`. A start with no word at that depth tries a shorter depth, down to `min`.
    for (let want = steps; want >= min; want--) {
      const ends = [...dist].filter(([word, d]) => d === want && graph.isCommon(word)).map(([word]) => word);
      if (ends.length) {
        const target = pick(ends);
        return { start, target, par: shortestPath(graph, start, target) };
      }
    }
  }
  throw new Error(`No puzzle for ${level}`);
}
