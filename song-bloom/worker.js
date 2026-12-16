import { tempo, beatCount } from './settings.js'
import { split, backingTrack, names, cleanEvents, rate } from './split.js'
self.onmessage = ({ data: { samples: data, analysis } }) => {
  const events = names.map(() => [])
  const flux = []
  const parts = split(data, fraction => postMessage(fraction), events, flux, analysis === 'lead')
  parts.push(data)
  const bpm = tempo(flux)
  const notes = cleanEvents(events, data.length / rate)
  const melody = notes.at(-1)
  const backing = melody.length ? backingTrack(data, melody) : null
  const buffers = parts.map(p => p.buffer)
  if (backing) buffers.push(backing.buffer)
  postMessage({ bpm, beats: beatCount(flux, bpm), parts, events: notes, backing }, buffers)
}
