import { weights } from './weights.js'

const keys = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')

// Compare the strongest pitches with their harmonics and possible lower roots.
export function candidates(mag, binHz) {
  const peaks = []
  for (let k = 7; k * binHz < 1650; k++) {
    if (mag[k] > .65 && mag[k] >= mag[k - 1] && mag[k] > mag[k + 1]) peaks.push(k)
  }
  peaks.sort((a, b) => mag[b] - mag[a])
  const scale = mag[peaks[0]]
  const result = []
  for (const k of peaks.slice(0, 8)) {
    if (mag[k] < scale * .12) break
    const left = mag[k - 1], right = mag[k + 1]
    const center = k + .5 * (right - left) / (2 * mag[k] - left - right)
    function read(bin) {
      if (bin < 6.5 || bin >= mag.length / 2 - 2) return 0
      const i = Math.round(bin)
      return Math.min(1, Math.max(mag[i - 1], mag[i], mag[i + 1]) / scale)
    }
    const features = [1, mag[k] / scale, read(center * 2), read(center * 3),
      read(center * 4), read(center * 5), read(center / 2), read(center / 3), read(center / 4)]
    const score = weights.reduce((sum, w, i) => sum + w * features[i], 0)
    const midi = Math.round(69 + 12 * Math.log2(center * binHz / 440))
    result.push({ midi, power: mag[k], score })
  }
  return result
}

// Trace the best path through adjacent frames. Silence breaks the path.
export function leadNotes(frames, hop, flute = false) {
  const path = []
  let previous = []
  for (let i = 0; i <= frames.length; i++) {
    const current = frames[i] || []
    if (!current.length && previous.length) {
      let best = previous.reduce((a, b) => a.total > b.total ? a : b)
      for (let j = i - 1; best; j--) {
        path[j] = best
        best = best.parent
      }
    }
    for (const item of current) {
      let max = previous.length ? -Infinity : 0
      for (const prior of previous) {
        const jump = Math.abs(prior.midi - item.midi)
        const penalty = flute ? Math.min(11, 2.5 + jump * .65) : Math.min(5, 1.6 + jump * .3)
        const total = prior.total - (jump ? penalty : 0)
        if (total > max) {
          max = total
          item.parent = prior
        }
      }
      item.total = item.score + max
    }
    previous = current
  }
  const events = []
  path.forEach(({ midi, power }, i) => {
    const start = i * hop
    const last = events.at(-1)
    const attack = last && start - last.start >= .095 &&
      power > (flute ? 3.5 : 2.2) * Math.min(path[i - 1]?.power || 0, path[i - 2]?.power || 0)
    if (last?.midi === midi && !attack && start - last.end < .001) last.end = start + hop
    else events.push({ start, end: start + hop, midi, note: keys[midi % 12] + (Math.floor(midi / 12) - 1) })
  })
  return events
}
