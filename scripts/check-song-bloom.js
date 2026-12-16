// Compare the detected pitch with a known lead every 10 ms, including rests.
import { split, rate, names, cleanEvents } from '../song-bloom/split.js'

const tune = [57, 60, 62, 64, null, 67, 65, 62, 60, 57, 55, null]
const hz = midi => 440 * 2 ** ((midi - 69) / 12)
for (const scene of ['Solo', 'Loud harmonic', 'Stereo accompaniment', 'Centered accompaniment']) {
  const mix = new Float32Array(rate * tune.length / 2)
  const side = new Float32Array(mix.length)
  for (let i = 0; i < mix.length; i++) {
    const time = i / rate
    const midi = tune[Math.floor(time * 2)]
    const phase = 2 * Math.PI * time * hz(midi)
    const lead = midi ? .14 * Math.sin(phase) + (scene === 'Loud harmonic' ? .38 : .055) * Math.sin(2 * phase) : 0
    const backing = scene.includes('accompaniment') ?
      .27 * Math.sin(2 * Math.PI * time * hz(71)) + .1 * Math.sin(2 * Math.PI * time * hz(52)) : 0
    mix[i] = lead + backing
    if (scene.startsWith('Stereo')) side[i] = backing
  }
  const scores = { scene }
  for (const method of ['quick', 'lead', 'focus']) {
    const events = names.map(() => [])
    split(mix, undefined, events, [], method === 'focus' ? method : method === 'lead', side)
    const notes = cleanEvents(events, mix.length / rate).at(-1)
    let hits = 0
    for (let i = 0; i < tune.length * 50; i++) {
      const t = (i + .5) / 100
      const pitch = notes.find(e => e.start <= t && e.end > t)?.midi ?? null
      if (pitch === tune[Math.floor(i / 50)]) hits++
    }
    scores[method] = (hits * 2 / tune.length).toFixed(1) + '%'
  }
  console.log(scores)
}
