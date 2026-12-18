import { focusNotes } from './focus.js'
import { candidates, leadNotes } from './lead.js'
export const names = ['Voice', 'Humming', 'Piano', 'Flute', 'Beats', 'Bass', 'Plucked strings', 'Bowed strings', 'Reeds', 'Brass']
export const rate = 16000
const n = 1024
const vector = () => new Float32Array(n)
const windowFn = vector().map((_, i) => Math.sin(Math.PI * i / n))
const cos = vector().map((_, i) => Math.cos(2 * Math.PI * i / n))
const sin = vector().map((_, i) => Math.sin(2 * Math.PI * i / n))

function fft(x, y, sign) {
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    while (j & bit) { j ^= bit; bit >>= 1 }
    j ^= bit
    if (i < j) {
      const a = x[i], b = y[i]
      x[i] = x[j]; y[i] = y[j]
      x[j] = a; y[j] = b
    }
  }
  for (let width = 1; width < n; width *= 2) {
    for (let start = 0; start < n; start += width * 2) {
      for (let i = start, k = 0; i < start + width; i++, k += n / (2 * width)) {
        const j = i + width
        const a = x[j] * cos[k] - sign * y[j] * sin[k]
        const b = y[j] * cos[k] + sign * x[j] * sin[k]
        x[j] = x[i] - a; y[j] = y[i] - b
        x[i] += a; y[i] += b
      }
    }
  }
}

// Use complementary masks so the sum gives the input signal.
export function split(input, progress = () => {}, events = names.map(() => []), flux = [], trackLead = false, side = null, alternatives = null) {
  const focus = trackLead === 'focus' || trackLead === 'flute'
  const frames = [], leadFrames = []
  events[names.length] = []
  const parts = names.map(() => new Float32Array(input.length))
  const x = vector(), y = vector(), a = vector(), b = vector()
  const mag = vector(), history = vector(), attack = vector()
  const masks = names.map(vector)
  const previous = names.map(() => 0), older = previous.slice()
  for (let t = -n / 2; t < input.length; t += n / 2) {
    if (t % 65536 === 0) progress(t / input.length)
    for (let i = 0; i < n; i++) x[i] = (input[t + i] || 0) * windowFn[i]
    y.fill(0)
    fft(x, y, -1)
    let rises = 0, increase = 0
    for (let k = 0; k <= n / 2; k++) {
      mag[k] = Math.sqrt(x[k] ** 2 + y[k] ** 2)
      increase += Math.max(0, mag[k] - history[k])
      if (mag[k] > history[k] * 2 + .01) rises++
    }
    for (let k = 0; k <= n / 2; k++) {
      const m = mag[k] + 1e-8
      const onset = Math.max(0, 1 - history[k] / m)
      attack[k] = Math.max(onset, attack[k] * .89)
      history[k] += .35 * (m - history[k])
      const noise = Math.min(1, ((mag[k - 3] || 0) + mag[k + 3]) / m)
      const beat = Math.min(.99, noise * .8 + onset * Math.min(1, rises / 65))
      const bass = k < 8 ? 1 - beat : 0
      const tone = 1 - beat - bass
      const rich = Math.min(1, ((mag[k * 2] || 0) + (mag[k * 3] || 0)) / m * 2)
      // A pure wind tone can have a sharp attack. Require harmonic support too.
      const piano = tone * attack[k] ** 2 * Math.min(1, rich ** 2 * 6)
      const voice = (tone - piano) * (k > 72 ? .95 : rich)
      const pure = tone - piano - voice
      const hum = pure * Math.min(1, Math.max(0, (28 - k) / 9))
      // Estimate instrument families from attacks and the harmonic spectrum.
      const second = mag[2 * k] || 0
      const third = mag[3 * k] || 0
      const upper = (mag[4 * k] || 0) + (mag[5 * k] || 0)
      const bright = Math.min(1, upper / m * 4)
      const pluck = piano * Math.min(1, bright + third / m)
      const reed = voice * Math.max(0, (third - second) / (third + second + .0001))
      const brass = (voice - reed) * bright * Math.min(1, second / m * 2)
      const strings = (voice - reed - brass) * bright
      masks[0][k] = voice - reed - brass - strings
      masks[1][k] = hum
      masks[2][k] = piano - pluck
      masks[6][k] = pluck
      masks[7][k] = strings
      masks[8][k] = reed
      masks[9][k] = brass
      masks[3][k] = pure - hum; masks[4][k] = beat; masks[5][k] = bass
    }
    if (alternatives) leadFrames.push(candidates(mag, rate / n))
    if (focus || alternatives) {
      const center = mag.slice(0, n / 2)
      if (side) {
        for (let i = 0; i < n; i++) a[i] = (side[t + i] || 0) * windowFn[i]
        b.fill(0)
        fft(a, b, -1)
        for (let i = 0; i < center.length; i++) {
          const width = Math.hypot(a[i], b[i])
          center[i] *= 1 / (1 + 2 * (width / (center[i] + .001)) ** 2)
        }
      }
      frames.push(center)
    } else if (trackLead) frames.push(candidates(mag, rate / n))
    flux.push(increase)
    for (let j = 0; j <= parts.length; j++) {
      const mix = j === parts.length
      let peak = 0, bin = 0
      for (let k = mix ? 8 : 3; k < 105; k++) {
        const power = mag[k] * (mix ? 1 : masks[j][k])
        if (power > peak && mag[k] >= mag[k - 1] && mag[k] > mag[k + 1]) {
          peak = power
          bin = k
        }
      }
      const list = events[j], last = list.at(-1)
      const time = (t + n / 2) / rate
      if (j === 4) {
        if (rises > 35 && (!last || time - last.start > .1))
          list.push({ start: time, end: time + .1, note: 'Hit' })
      } else if (peak > .65) {
        const left = mag[bin - 1], right = mag[bin + 1]
        const offset = .5 * (right - left) / (2 * mag[bin] - left - right)
        const midi = Math.round(69 + 12 * Math.log2((bin + offset) * rate / n / 440))
        const note = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')[midi % 12] + (Math.floor(midi / 12) - 1)
        const repeated = last && time - last.start >= .095 && peak > 2.2 * Math.min(previous[j], older[j])
        if (last?.note === note && !repeated && time - last.end < .04) last.end = time + .032
        else list.push({ start: time, end: time + .032, note, midi })
      }
      older[j] = previous[j]
      previous[j] = peak
      if (mix) continue
      const part = parts[j]
      for (let i = 0; i < n; i++) {
        const gain = masks[j][Math.min(i, n - i)]
        a[i] = x[i] * gain; b[i] = y[i] * gain
      }
      fft(a, b, 1)
      for (let i = Math.max(0, -t); i < n && t + i < input.length; i++)
        part[t + i] += a[i] * windowFn[i] / n
    }
  }
  if (alternatives) {
    const hop = n / (2 * rate)
    const filter = notes => notes.map(e => ({ ...e, end: Math.min(e.end, input.length / rate) }))
      .filter(e => e.end - e.start > .06)
    alternatives.quick = filter(events[names.length])
    alternatives.lead = filter(leadNotes(leadFrames, hop))
    alternatives.focus = filter(focusNotes(frames, rate / n, hop, false))
    alternatives.flute = filter(focusNotes(frames, rate / n, hop, true))
    events[names.length] = alternatives[trackLead]
  } else if (focus) events[names.length] = focusNotes(frames, rate / n, n / (2 * rate), trackLead === 'flute')
  else if (trackLead) events[names.length] = leadNotes(frames, n / (2 * rate))
  return parts
}

// Join a gap of at most one analysis step. Keep adjacent attacks separate.
export function smoothNotes(notes) {
  const result = []
  for (const note of notes) {
    const last = result.at(-1)
    const gap = last && Math.round((note.start - last.end) * rate)
    if (gap > 0 && gap <= .032 * rate && Number.isFinite(note.midi) && last.midi === note.midi)
      last.end = note.end
    else result.push({ ...note })
  }
  return result
}

// Ignore clicks at file boundaries and short fragments between stable pitches.
export function cleanEvents(events, duration) {
  return events.map((list, i) => {
    const clean = list.map(e => ({ ...e, end: Math.min(e.end, duration) }))
      .filter(e => e.end - e.start > (i === names.length ? .06 : .09) && (i !== 4 || e.start > .032))
    // A single attack at the start can come from any sustained tone.
    if ((i === 2 || i === 6) && clean.length === 1 && clean[0].start < .065)
      return []
    return smoothNotes(clean)
  })
}

// Read the same 64 ms window at any playback speed.
export function spectrum(samples, time) {
  const x = vector(), y = vector()
  const start = Math.round(time * rate) - n / 2
  for (let i = 0; i < n; i++) x[i] = (samples[start + i] || 0) * windowFn[i] ** 2
  fft(x, y, -1)
  const bands = new Float32Array(56)
  for (let k = 2; k < n / 2; k++) {
    const band = Math.floor(bands.length * Math.log1p(k / 12) / Math.log1p(n / 24))
    const magnitude = 4 * Math.hypot(x[k], y[k]) / n
    bands[band] = Math.max(bands[band], Math.min(1, Math.log1p(300 * magnitude) / Math.log(301)))
  }
  return bands
}

// Reduce the melody and its harmonics. Keep the original timing and gaps.
export function backingTrack(samples, melody, origin = 0) {
  const output = new Float32Array(samples.length)
  const x = vector(), y = vector()
  let cursor = 0
  for (let t = -n / 2; t < samples.length; t += n / 2) {
    const time = (origin * rate + t + n / 2) / rate
    while (cursor < melody.length && melody[cursor].end <= time) cursor++
    const note = melody[cursor]
    for (let i = 0; i < n; i++) x[i] = (samples[t + i] || 0) * windowFn[i]
    if (note && time >= note.start) {
      y.fill(0)
      fft(x, y, -1)
      const fundamental = 440 * 2 ** ((note.midi - 69) / 12) * n / rate
      for (let k = 1; k < n / 2; k++) {
        const harmonic = Math.round(k / fundamental)
        if (harmonic < 1 || harmonic > 8) continue
        const distance = Math.abs(k - harmonic * fundamental)
        const width = Math.min(fundamental * .42, 1.7 + k * .025)
        const depth = harmonic === 1 ? .97 : .81 / Math.sqrt(harmonic - 1)
        const gain = 1 - depth * Math.min(1, Math.max(0, width - distance))
        x[k] *= gain; x[n - k] *= gain
        y[k] *= gain; y[n - k] *= gain
      }
      fft(x, y, 1)
      for (let i = 0; i < n; i++) x[i] /= n
    }
    for (let i = Math.max(0, -t); i < n && t + i < samples.length; i++)
      output[t + i] += x[i] * windowFn[i]
  }
  return output
}

export function correctBacking(source, backing, melody, event) {
  const hop = n / 2
  const start = Math.max(0, Math.floor(event.start * rate / hop) * hop - n)
  const end = Math.min(source.length, Math.ceil(event.end * rate / hop) * hop + n)
  const replacement = backingTrack(source.subarray(start, end), melody, start / rate)
  const left = start === 0 ? 0 : hop
  const right = end === source.length ? replacement.length : replacement.length - hop
  backing.set(replacement.subarray(left, right), start + left)
}
