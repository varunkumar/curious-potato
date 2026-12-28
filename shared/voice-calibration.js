// Keep only level measurements. A brief click must not set the room level.
function median(levels) {
  const sorted = [...levels].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

export function voiceCalibration() {
  const room = [];
  const candidate = [];
  let noise,
    hum,
    held = 0,
    quiet = 0;
  return function measure(level, elapsed, dt) {
    if (hum !== undefined) return { noise, hum };
    if (elapsed < 1600) {
      if (elapsed >= 500) room.push(level);
      return { prompt: 'Listening · Stay quiet' };
    }
    noise ??= median(room);
    // Recover if the player started humming before the prompt.
    if (level < noise * 0.7) {
      quiet += dt;
      if (quiet >= 300) noise += (level - noise) * 0.2;
    } else quiet = 0;

    if (level > noise + Math.max(0.00002, noise * 0.65)) {
      candidate.push(level);
      held += dt;
      if (held >= 400 && candidate.length >= 5) {
        hum = median(candidate);
        return { noise, hum };
      }
      return { prompt: 'Hum steadily · Keep going' };
    }
    held = 0;
    candidate.length = 0;
    if (elapsed > 5000 && level < 0.00001) {
      return { prompt: 'Mic on · No signal yet. Check your input or hum closer.' };
    }
    return { prompt: elapsed > 5000 ? 'Mic on · Hum steadily for half a second' : 'Hum steadily now' };
  };
}
