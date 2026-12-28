export function random(seed) {
  return (n) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  };
}

export function shuffle(items, roll) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = roll(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function flight(level, hum) {
  return level < hum * 0.32 ? 1 : level > hum * 1.8 ? -1 : 0;
}

export function fresh(make, history, seed) {
  let best,
    rank = -1;
  for (let i = 0; i < 20; i++) {
    const round = make((seed + i * 2654435761) >>> 0);
    const age = history.indexOf(round.key);
    if (age < 0) return round;
    if (age > rank) {
      rank = age;
      best = round;
    }
  }
  return best;
}
