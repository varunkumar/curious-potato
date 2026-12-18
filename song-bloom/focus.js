import { candidates, leadNotes } from './lead.js'

// Estimate a persistent background from the average level in each band.
export function focusNotes(frames, binHz, hop, flute) {
  const levels = new Float32Array(frames[0].length)
  const floor = levels.slice()
  const paths = []
  for (let start = 0; start < frames.length; start += 96) {
    floor.fill(0)
    const first = Math.max(0, start - 48)
    const last = Math.min(frames.length, start + 144)
    let max = 0
    for (let i = first; i < last; i++) {
      const frame = frames[i]
      for (let k = 7; k < frame.length; k++) {
        floor[k] += frame[k] / (last - first)
        if (k * binHz >= (flute ? 250 : 110)) max = Math.max(max, frame[k])
      }
    }
    // Only suppress bins that stay above half their mean for most of the window.
    for (let k = 7; k < floor.length; k++) {
      let stable = 0
      for (let i = first; i < last; i += 3) {
        if (frames[i][k] >= .5 * floor[k]) stable++
      }
      if (stable * 3 < .82 * (last - first)) floor[k] = 0
    }
    // Keep a sustained solo when the whole phrase has only one pitch.
    let changes = 0
    for (let i = first; i < last; i += 4) {
      for (let k = 7; k < floor.length; k++) {
        if (frames[i][k] - floor[k] > max * .22) {
          changes++
          break
        }
      }
    }
    for (let i = start; i < Math.min(start + 96, frames.length); i++) {
      for (let k = 7; k < levels.length; k++) {
        levels[k] = Math.max(0, frames[i][k] - (changes > (last - first) / 12 ? floor[k] : 0))
      }
      paths.push(flute ? windPeaks(levels, binHz, max) : candidates(levels, binHz))
    }
  }
  const notes = leadNotes(paths, hop, flute)
  if (!flute) return notes
  // A short detour during vibrato should not strike a new piano key.
  const stable = []
  for (const note of notes) {
    const prior = stable.at(-1)
    if (note.end - note.start < .09) continue
    if (prior && note.midi === prior.midi && note.start - prior.end > .01 && note.start - prior.end < .1) {
      prior.end = note.end
    } else stable.push(note)
  }
  return stable
}

function windPeaks(mag, binHz, max) {
  const peaks = []
  for (let i = Math.ceil(250 / binHz); i * binHz < 2100; i++) {
    const power = mag[i]
    const left = mag[i - 1], right = mag[i + 1]
    if (power < Math.max(.72, max * .075) || power < left || power <= right) continue
    const hz = binHz * (i + .5 * (right - left) / (2 * power - left - right))
    const midi = Math.round(69 + 12 * Math.log2(hz / 440))
    const harmonic = Math.max(mag[2*i - 1], mag[2*i], mag[2*i + 1])
    const clarity = Math.max(0, 1 - (mag[i - 3] + mag[i + 3]) / power)
    const score = 3 * Math.log(power) + Math.min(1, harmonic / power) + clarity
    peaks.push({ midi, power, score })
  }
  return peaks.sort((a, b) => b.score - a.score).slice(0, 6)
}
