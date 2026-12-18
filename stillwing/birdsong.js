// Each whistle has a start pitch, a high point, an end pitch and a duration.
const calls = [
  [[1510, 2350, 1980, .16], [1820, 2720, 1680, .23]],
  [[2080, 2920, 2500, .09], [2230, 3050, 2420, .09], [2400, 3000, 1840, .17]],
  [[1420, 1950, 1270, .28], [1550, 2100, 1820, .14], [1620, 2320, 1300, .24]],
  [[2580, 3100, 2120, .07], [2460, 3050, 2090, .08], [2310, 2900, 2000, .09], [2160, 2830, 1780, .12]],
];

export function phrase(random = Math.random) {
  const call = calls[Math.floor(random() * calls.length)];
  const pitch = .9 + random() * .22;
  const pace = .85 + random() * .35;
  let offset = 0;
  return call.map(([from, peak, to, length]) => {
    const duration = length * pace;
    const note = { offset, duration, from: from * pitch, peak: peak * pitch, to: to * pitch };
    offset += duration + .025 + random() * .055;
    return note;
  });
}

export function birdsong(ctx, output) {
  const bus = ctx.createGain();
  bus.connect(output);
  let timer;

  function sing() {
    const now = ctx.currentTime;
    const level = .025 + Math.random() * .035;
    for (const { offset, duration, from, peak, to } of phrase()) {
      const start = now + offset;
      const end = start + duration;
      const voice = ctx.createOscillator();
      const volume = ctx.createGain();
      voice.frequency.setValueAtTime(from, start);
      voice.frequency.exponentialRampToValueAtTime(peak, start + duration * .36);
      voice.frequency.exponentialRampToValueAtTime(to, end);
      volume.gain.setValueAtTime(0, start);
      volume.gain.linearRampToValueAtTime(level, start + .018);
      volume.gain.linearRampToValueAtTime(level * .65, start + duration * .62);
      volume.gain.exponentialRampToValueAtTime(.0001, end);
      voice.connect(volume).connect(bus);
      voice.onended = () => volume.disconnect();
      voice.start(start);
      voice.stop(end);
    }
    timer = setTimeout(sing, 1600 + Math.random() * 3200);
  }

  timer = setTimeout(sing, 450);
  return () => {
    clearTimeout(timer);
    bus.gain.setTargetAtTime(0, ctx.currentTime, .01);
    setTimeout(() => bus.disconnect(), 80);
  };
}
