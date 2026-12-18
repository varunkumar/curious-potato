// Voice and tone numbers come from the PSR-I610 data list and CTK-2550 tone list.
const presets = {
  Voice: ['664 Choir Aahs 1', '114 Choir Aahs', 'Smooth, connected notes'],
  Humming: ['669 Voice Oohs', '115 Voice Doo', 'Soft, connected notes'],
  Piano: ['470 Grand Piano', '001 Stereo Grand Piano', 'Light sustain'],
  Flute: ['282 Flute', '155 Flute 1', 'No sustain, short breath gaps'],
  Beats: ['405 Standard Kit 1', '395 Standard Set 1', 'Short hits, no sustain'],
  Bass: ['590 Acoustic Bass', '079 Acoustic Bass', 'Short low notes, no sustain'],
  'Plucked strings': ['012 S.Art Lite Sitar 1', '065 Nylon Str.Guitar', 'Separate attacks, no sustain'],
  'Bowed strings': ['008 Indian Violin', '089 Violin', 'Smooth bow strokes'],
  Reeds: ['272 Clarinet', '151 Clarinet', 'Connected notes, no sustain'],
  Brass: ['250 Trumpet', '122 Mellow Trumpet', 'Firm attacks, no sustain']
}

export function setup(name, model, bpm, speed, beats) {
  const preset = presets[name]
  const tempo = bpm ? Math.round(bpm * speed) + ' BPM' : 'Tempo unclear'
  return [
    (model === 0 ? 'Voice ' : 'Tone ') + preset[model],
    tempo + ' · ' + (beats ? beats + ' beats per bar' : 'Meter unclear'),
    preset[2]
  ]
}

// Compare onset envelopes at possible beat periods. Reject weak or sparse matches.
export function tempo(flux) {
  const mean = flux.reduce((sum, value) => sum + value, 0) / flux.length
  const peaks = flux.map(value => Math.max(0, value - mean))
  const energy = peaks.reduce((sum, value) => sum + value * value, 0)
  if (!energy) return null
  let score = .24, period = 0
  for (let lag = 11; lag <= 31 && lag * 4 < peaks.length; lag++) {
    let sum = 0, weighted = 0
    for (let i = lag + 1; i < peaks.length - 1; i++) {
      const previous = peaks[i - lag]
      sum += previous * (peaks[i] + .5 * (peaks[i - 1] + peaks[i + 1]))
      weighted += previous * .5 * (peaks[i + 1] - peaks[i - 1])
    }
    const match = sum / energy * Math.min(1, Math.sqrt(20 / lag))
    if (match > score) {
      score = match
      period = lag + weighted / sum
    }
  }
  if (!period) return null
  // Average over several beats to reduce rounding errors from 32 ms frames.
  const onsets = []
  peaks.forEach((v, i) => {
    if (v > 0 && v >= peaks[i - 1] && v > peaks[i + 1]) onsets.push(i)
  })
  const spans = []
  for (let i = 0; i < onsets.length; i++) {
    for (let j = i + 1; j < onsets.length; j++) {
      const span = onsets[j] - onsets[i]
      if (span > period * 4.25) break
      if (span >= period * 3.75) spans.push(span / 4)
    }
  }
  if (spans.length >= 4) period = spans.reduce((a, b) => a + b) / spans.length
  return Math.round(60 / (.032 * period))
}

// Look for recurring accents. A uniform pulse gives no evidence of a bar.
export function beatCount(flux, bpm) {
  if (!bpm) return null
  const period = 60 / (.032 * bpm)
  // Center the windows on attacks so a beat cannot fall between two bars.
  let x = 0, y = 0
  flux.forEach((v, i) => {
    x += v * Math.cos(2 * Math.PI * i / period)
    y += v * Math.sin(2 * Math.PI * i / period)
  })
  const start = period * (.5 + Math.atan2(y, x) / (2 * Math.PI))
  const beats = []
  for (let i = start; i + period <= flux.length; i += period)
    beats.push(Math.max(...flux.slice(Math.round(i), Math.round(i + period))))
  const mean = beats.reduce((a, b) => a + b, 0) / beats.length
  const accents = beats.map(v => v - mean)
  const energy = accents.reduce((a, b) => a + b * b, 0)
  if (energy < mean ** 2 * beats.length * .015) return null
  let best = .4, count = null
  for (const n of [2, 3, 4, 6, 7, 8]) {
    if (beats.length < 3 * n) break
    let sum = 0
    for (let i = n; i < beats.length; i++) sum += accents[i] * accents[i - n]
    const margin = count && n % count === 0 ? .15 : 0
    if (sum / energy > best + margin) {
      best = sum / energy
      count = n
    }
  }
  return count
}
