import { rate } from './split.js'

// Reuse each sampled pitch for repeated keys. Higher partials decay first.
export function piano(events, length) {
  const samples = new Float32Array(length)
  const tones = new Map()
  for (const { midi, start, end } of events) {
    if (!Number.isFinite(midi)) continue
    const offset = Math.round(start * rate)
    const held = Math.round((end - start) * rate)
    const count = Math.min(length - offset, held + rate / 5, rate * 5)
    let tone = tones.get(midi)
    if (!tone || tone.length < count) {
      const frequency = 440 * 2 ** ((midi - 69) / 12)
      tone = new Float32Array(count)
      for (let i = 0; i < count; i++) {
        const t = i / rate
        const phase = 2 * Math.PI * frequency * t
        const fade = Math.exp(-2 * t)
        const attack = Math.min(1, t / .012)
        tone[i] = attack * attack * (3 - 2 * attack) * fade * (
          .41 * Math.sin(phase) + .14 * Math.sin(phase * 1.0015)
          + fade * (.21 * Math.sin(phase * 2.001) + .11 * Math.sin(phase * 3.004))
          + .08 * Math.exp(-22 * t) * Math.sin(phase * 4.01))
      }
      tones.set(midi, tone)
    }
    // Fade to silence even if the recording ends during a note.
    const release = Math.min(held, Math.max(0, count - 1 - .012 * rate))
    const tail = Math.max(1, count - 1 - release)
    for (let i = 0; i < count; i++) {
      const remaining = Math.min(1, (count - 1 - i) / tail)
      samples[offset + i] += tone[i] * remaining ** 3
    }
  }
  return samples
}

export function practiceSheet(song, part, events) {
  const lines = [song, part + ' · Estimated keyboard notes', '', 'Practice']
  if (!events.length) lines.push('No clear notes detected.')
  let phrase = []
  let previous = 0
  for (const event of events) {
    if (phrase.length && (phrase.length >= 12 || event.start - previous > .5)) {
      lines.push(phrase.join('  '))
      phrase = []
    }
    phrase.push(event.note)
    previous = event.end
  }
  lines.push(phrase.join('  '), '', 'Start (s)    End (s)      Note')
  for (const e of events)
    lines.push(e.start.toFixed(2).padEnd(13) + e.end.toFixed(2).padEnd(13) + e.note)
  return lines.join('\n') + '\n'
}
