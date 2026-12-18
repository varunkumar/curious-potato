import { tempo, beatCount } from './settings.js'
import { split, backingTrack, names, cleanEvents, smoothNotes, rate } from './split.js'
self.onmessage = ({ data: { samples: data, side, local, analysis } }) => {
  const events = names.map(() => [])
  const flux = []
  const alternatives = { ...local }
  const parts = split(data, fraction => postMessage(fraction), events, flux, analysis, side, alternatives)
  parts.push(data)
  const bpm = tempo(flux)
  const notes = cleanEvents(events, data.length / rate)
  const melody = notes.at(-1)
  for (const id of Object.keys(alternatives))
    alternatives[id] = id === analysis ? melody : smoothNotes(alternatives[id])
  const backing = melody.length ? backingTrack(data, melody) : null
  const buffers = parts.map(p => p.buffer)
  if (backing) buffers.push(backing.buffer)
  postMessage({ alternatives, bpm, beats: beatCount(flux, bpm), parts, events: notes, backing }, buffers)
}
