import { test, expect } from 'vitest';
import { flight, fresh, shuffle } from '../../shared/rounds.js';
import { problem, evaluate } from '../../math-copter/problems.js';
import { course, response } from '../../pip-hops/course.js';

test('silence descends, a hum holds altitude, a louder voice climbs', () => {
  expect([0, 0.08, 0.1, 0.15, 0.2].map((n) => flight(n, 0.1))).toEqual([1, 0, 0, 0, -1]);
});
test('Pip distinguishes quiet, soft, short and sustained sounds', () => {
  expect([response(1, 0), response(0, 500), response(-1, 300), response(-1, 550)]).toEqual([
    'Stop',
    'Walk',
    'Jump',
    'Glide',
  ]);
});
test('recent keys are skipped', () => {
  expect(fresh((key) => ({ key }), [42], 42).key).not.toBe(42);
});
function solve(p) {
  const answers = new Set();
  function visit(path) {
    const result = evaluate(p, path);
    if (result.error) return;
    if (result.done) {
      answers.add(result.id);
      return;
    }
    for (let j = 0; j < p.deck.length && answers.size < (p.need || 1); j++) {
      if (!path.includes(j)) visit([...path, j]);
    }
  }
  visit([]);
  return answers.size;
}
for (let w = 0; w < 4; w++)
  test(
    'Math Copter world ' + w + ' has enough solutions',
    () => {
      for (let k = 0; k < 10; k++) {
        const keys = new Set();
        for (let i = 0; i < 1000; i++) {
          const seed = (i * 2654435761) >>> 0;
          const p = problem(w, k, seed);
          if (solve(p) !== (p.need || 1)) throw Error(JSON.stringify({ w, k, seed, p }));
          keys.add(p.key);
        }
        expect(keys.size).toBeGreaterThan(1);
      }
    },
    30000,
  );
test('courses replay and stay in reach', () => {
  for (let w = 0; w < 3; w++)
    for (let k = 0; k < 5; k++) {
      const keys = new Set();
      for (let i = 0; i < 1000; i++) {
        const p = course(w, k, (i * 2654435761) >>> 0);
        keys.add(p.key);
        if (p.widths.some((x, j) => x > (p.sequence[j] === 'Glide' ? 180 : 120))) throw Error(p.key);
      }
      expect(keys.size).toBeGreaterThan(1);
      expect(course(w, k, 22)).toEqual(course(w, k, 22));
    }
});

test('a round with no distractors needs no shuffle', () => {
  expect(
    shuffle([], () => {
      throw Error('unexpected roll');
    }),
  ).toEqual([]);
});
test('a prime mismatch explains the factors', () => {
  const p = { goal: 'Find primes', good: [3], deck: [4, 3] };
  expect(evaluate(p, [0]).error).toBe('4 = 2 × 2');
});
