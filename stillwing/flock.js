export function flock(random = Math.random) {
  const still = Math.floor(random() * 72);
  return Array.from({ length: 72 }, (_, i) => ({
    still: i === still,
    color: Math.floor(random() * 5),
    facing: random() < .5 ? -1 : 1,
  }));
}

export function hop(random = Math.random) {
  const side = random() < .5 ? -1 : 1;
  return {
    x: side * (7 + random() * 6),
    y: 14 + random() * 9,
    delay: random() * 1750 + 250,
    duration: 680 + random() * 430,
  };
}

export function stopwatch() {
  let elapsed = 0;
  let start = null;
  return {
    run(active, now) {
      if (active && start === null) start = now;
      if (!active && start !== null) {
        elapsed += now - start;
        start = null;
      }
    },
    read(now) {
      const ms = elapsed + (start === null ? 0 : now - start);
      const digits = n => String(Math.floor(n)).padStart(2, '0');
      return digits(ms / 60000) + ':' + digits(ms / 1000 % 60);
    },
  };
}
