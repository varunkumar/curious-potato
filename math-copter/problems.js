import { random, shuffle } from '../shared/rounds.js';

export const worlds = ['Number Hunt', 'Make the Target', 'Fraction Skies', 'Integer Expedition'];
export const skills = [
  'Count dots|Add|Subtract|Even or odd|Arrays|Multiples|Factors|Primes|Common factors|Common multiples',
  'Add two|Add three|Subtract|Add and subtract|Multiply|Divide|Three tiles|Use division|Parentheses|Two solutions',
  'Halves|Quarters|Thirds|Equivalent fractions|Same denominator|Sixths|Mixed parts|Decimals|Percentages|Two fills',
  'Height|Depth|Compare|Opposite|Return to zero|Dive|Rise|Two moves|Three moves|Two routes',
].map((s) => s.split('|'));

function explain(p, n) {
  if (typeof n === 'string') {
    const [x, op, y] = n.split(' ');
    return n + ' = ' + (op === '+' ? Number(x) + Number(y) : x - y);
  }
  const nums = p.goal.match(/\d+/g)?.map(Number);
  if (p.goal === 'Find primes') {
    if (n === 1) return '1 has only one factor. A prime has two.';
    const divisor = range(n).find((x) => x > 1 && n % x === 0);
    return n + ' = ' + divisor + ' × ' + n / divisor;
  }
  if (p.goal.includes('factors') || p.goal.includes('Factors')) {
    const x = nums.find((x) => x % n);
    return x + ' ÷ ' + n + ' leaves ' + (x % n);
  }
  if (p.goal.includes('multiples') || p.goal.includes('Multiples')) {
    const x = nums.find((x) => n % x);
    return n + ' ÷ ' + x + ' leaves ' + (n % x);
  }
  if (p.goal.includes('rows')) return nums.join(' × ') + ' = ' + p.good[0];
  if (p.goal.startsWith('Count')) return n > p.good[0] ? 'Too many. Count again.' : 'Too few. Count again.';
  return n + (n % 2 ? ' is odd.' : ' is even.');
}

const range = (n) => Array.from({ length: n }, (_, i) => i + 1);
const sign = (n) => (n > 0 ? '+' + n : String(n));
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const fraction = (a, b) => (a === b ? '1' : a / gcd(a, b) + '/' + b / gcd(a, b));

function hunt(k, r) {
  const a = 2 + r(8),
    b = a + 1,
    t = 5 + r(6),
    even = r(2);
  if (k === 0) return { goal: 'Count  ' + '●'.repeat(t), good: [t], bad: [t - 1, t + 1] };
  if (k <= 2) {
    const tile = (i, offset) => (k === 1 ? i + ' + ' + (t - i + offset) : t + i + offset + ' − ' + i);
    return {
      goal: 'Choose both expressions that equal ' + t,
      good: [tile(1, 0), tile(2, 0)],
      bad: [tile(3, 1), tile(4, -1)],
    };
  }
  if (k === 4)
    return {
      goal: 'How many dots are in ' + a + ' rows of ' + b + '?',
      good: [a * b],
      bad: [a * b + a, a * b - 1],
    };
  const [goal, rule, max] = {
    3: ['Collect ' + (even ? 'odd' : 'even') + ' numbers', (n) => n % 2 === even, 50],
    5: ['Multiples of ' + a, (n) => n % a === 0, 100],
    6: ['Factors of ' + a * b, (n) => (a * b) % n === 0, a * b],
    7: [
      'Find primes',
      (n) => n > 1 && !range(Math.floor(Math.sqrt(n))).some((d) => d > 1 && n % d === 0),
      100,
    ],
    8: ['Common factors of ' + 2 * a + ' and ' + 3 * a, (n) => a % n === 0, 2 * a],
    9: ['Common multiples of ' + a + ' and ' + b, (n) => n % (a * b) === 0, 3 * a * b],
  }[k];
  const pool = shuffle(range(max), r);
  return { goal, good: pool.filter(rule).slice(0, 3), bad: pool.filter((n) => !rule(n)).slice(0, 2) };
}

function target(k, r) {
  const a = 2 + r(4),
    b = 2 + r(4),
    c = (k === 8 ? 2 : 1) + r(4),
    d = 2 + r(5);
  const [value, tiles, pattern, goal] = [
    [a + b, [a, b], '+', 'Choose two numbers that add up to'],
    [a + b + c, [a, b, c], '++', 'Choose three numbers that add up to'],
    [a, [a + b, b], '−', 'Subtract one number from another to get'],
    [a + b - c, [a, b, c], '+−', 'Add two numbers, then subtract a third to get'],
    [a * d, [a, d], '×', 'Multiply two numbers to get'],
    [a, [a * d, d], '÷', 'Divide one number by another to get'],
    [a * b + c, [a, b, c], '×+', 'Multiply two numbers, then add a third to get'],
    [a + c, [a * b, b, c], '÷+', 'Divide two numbers, then add a third to get'],
    [(a + b) * c, [a, b, c], '()', 'Add two numbers, then multiply their sum to get'],
    [6 * d, [2, 3 * d, 3, 2 * d], '×', 'Find two pairs of numbers that multiply to'],
  ][k];
  return { goal: goal + ' ' + value, value, tiles: [...tiles, value + 2], pattern, need: k === 9 ? 2 : 1 };
}

function tank(k, r) {
  const d = 3 + r(7),
    n = 1 + r(d - 1),
    pct = 1 + r(19),
    tenth = 1 + r(9);
  const [unit, start, parts, goal] = [
    [2, r(2), [1, 1]],
    [4, r(2), [1, 1, 2]],
    [3, 1 + r(2), [1, 1]],
    [d, d - n, [n], 'Match ' + n + '/' + d],
    [d, r(d - 2), [1, d - 1]],
    [6, r(3), [1, 1, 2, 2]],
    [12, r(2) * 3, [3, 3, 2, 4]],
    [100, 100 - tenth * 10, [tenth * 10], 'Match ' + tenth * 10 + '/100'],
    [20, 20 - pct, [pct], 'Match ' + fraction(pct, 20)],
    [12, r(2) * 6, [6, 3, 3, 4, 2], 'Fill the tank in two different ways'],
  ][k];
  if (k === 4) parts[1] -= start;
  const label = (x) =>
    k === 3
      ? 2 * x + '/' + 2 * unit
      : k === 7
        ? (x / unit).toFixed(2)
        : k === 8
          ? x * 5 + '%'
          : k === 4
            ? x + '/' + unit
            : fraction(x, unit);
  const choices = shuffle(
    range(unit - 1).filter((x) => !parts.includes(x) && x !== unit - start),
    r,
  );
  const tiles = [...parts, ...choices.slice(0, Math.min(2, 6 - parts.length))];
  return {
    goal: goal || 'Fill the fuel tank exactly to 1 whole',
    unit,
    start,
    tiles,
    label,
    need: k === 9 ? 2 : 1,
  };
}

function expedition(k, r) {
  const a = 1 + r(8),
    b = 1 + r(8),
    c = 1 + r(4);
  const [start, value, tiles, goal] = [
    [0, a, [a], 'Fly ' + a + ' units above sea level'],
    [0, -a, [-a], 'Dive ' + a + ' units below sea level'],
    [0, a, [a, -b], 'Which is higher?'],
    [0, -a, [-a], 'Which number is the opposite of ' + a + '?'],
    [a, 0, [-a]],
    [a, -b, [-a - b]],
    [-a, b, [a + b]],
    [a, b, [b, -a]],
    [-a, b - c, [a, b, -c]],
    [0, a + b, [a, b, a + b + 1, -1]],
  ][k];
  const moves = k === 8 ? 3 : k >= 7 ? 2 : 1;
  return {
    start,
    value,
    goal:
      goal ||
      'Go from ' + sign(start) + ' to ' + sign(value) + ' in ' + moves + ' move' + (moves === 1 ? '' : 's'),
    moves,
    tiles:
      k === 2
        ? tiles
        : [
            ...tiles,
            ...shuffle(
              range(16)
                .flatMap((x) => [x, -x])
                .filter((x) => !tiles.includes(x) && Math.abs(x + start) <= 20),
              r,
            ).slice(0, 2),
          ],
    label: sign,
    need: k === 9 ? 2 : 1,
  };
}

export function problem(w, k, seed) {
  const r = random(seed);
  const p = [hunt, target, tank, expedition][w](k, r);
  p.key = JSON.stringify([
    w,
    k,
    p.goal,
    p.start,
    p.good?.slice().sort(),
    w === 3 ? p.value : w === 2 ? p.unit : p.tiles?.slice().sort(),
  ]);
  p.deck = shuffle(p.tiles || [...p.good, ...p.bad], r);
  return p;
}

export function evaluate(p, indices) {
  const v = indices.map((i) => p.deck[i]);
  const [a, b, c] = v;
  const sorted = [...v].sort().join(',');
  if (p.good) {
    const miss = v.find((n) => !p.good.includes(n));
    return {
      error: miss !== undefined ? explain(p, miss) : '',
      done: v.length === p.good.length,
      text: v.length + ' / ' + p.good.length + ' collected',
    };
  }
  if (p.pattern) {
    const op = p.pattern === '()' ? '+×' : p.pattern;
    const line = Array.from({ length: op.length + 1 }, (_, i) => (i ? op[i - 1] : '') + (v[i] ?? '□')).join(
      ' ',
    );
    const text = p.pattern === '()' ? '(' + line.replace(' ×', ') ×') : line;
    if (op[0] === '÷' && b && a % b) return { error: 'Try a division with no remainder.' };
    if (v.length <= op.length) return { text };
    const result = {
      '+': a + b,
      '++': a + b + c,
      '−': a - b,
      '+−': a + b - c,
      '×': a * b,
      '÷': a / b,
      '×+': a * b + c,
      '÷+': a / b + c,
      '()': (a + b) * c,
    }[p.pattern];
    return {
      text: text + ' = ' + result,
      done: result === p.value,
      error: result !== p.value ? text + ' makes ' + result : '',
      id: sorted,
    };
  }
  const total = v.reduce((x, y) => x + y, p.start);
  if (p.unit) {
    const match = p.goal.startsWith('Match');
    const exact = total === p.unit;
    const wrong = match && v.length > 0 && !exact;
    const text = match
      ? exact
        ? p.goal.slice(6) + ' = ' + p.label(a)
        : 'Choose an equal value'
      : 'Fuel ' + total + '/' + p.unit;
    return {
      total,
      text,
      done: exact,
      error: wrong
        ? p.label(a) + ' = ' + fraction(a, p.unit)
        : total > p.unit
          ? 'Too much by ' + fraction(total - p.unit, p.unit)
          : '',
      id: sorted,
    };
  }
  const done = v.length === p.moves;
  return {
    total,
    text: 'Position ' + sign(total),
    done: done && total === p.value,
    error:
      Math.abs(total) > 20
        ? 'Outside the scale'
        : done && total !== p.value
          ? 'That lands at ' + sign(total)
          : '',
    id: String(a),
  };
}
