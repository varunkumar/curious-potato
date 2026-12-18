import { test, expect } from 'vitest'
import { split, rate, names, cleanEvents, spectrum } from '../../song-bloom/split.js'

test('parts preserve the mix and a sustained low note goes to bass', () => {
  const song = new Float32Array(rate + 11).map((_, i) => Math.sin(2 * Math.PI * 78 * i / rate))
  const parts = split(song)
  expect(parts[5][5000]).toBeCloseTo(song[5000], 1)
  expect(song.every((v, i) => Math.abs(parts.reduce((s, p) => s + p[i], 0) - v) < .00001)).toBe(true)
})

test('a sustained A4 has an octave and a duration', () => {
  const events = Array.from({ length: names.length }, () => [])
  split(Float32Array.from({ length: rate }, (_, i) => Math.sin(880 * Math.PI * i / rate)), undefined, events)
  expect(events[3].some(e => e.note === 'A4' && e.end - e.start > .5)).toBe(true)
})

test('full song follows a melody across octaves and a rest', () => {
  const events = Array.from({ length: names.length }, () => [])
  const song = Float32Array.from({ length: rate * 2 }, (_, i) =>
    Math.sin(2 * Math.PI * [261.63, 0, 369.99, 523.25][Math.floor(i / 8000)] * i / rate))
  split(song, undefined, events)
  expect(events[names.length].filter(e => e.end - e.start > .09).map(e => e.note)).toEqual(['C4', 'F♯4', 'C5'])
})

import { piano, practiceSheet } from '../../song-bloom/practice.js'

test('piano follows note timing and pitch', () => {
  const notes = [{ start: .25, end: .6, midi: 69, note: 'A4' }]
  const audio = piano(notes, rate)
  expect(audio.slice(0, 4000).every(v => v === 0)).toBe(true)
  const events = names.map(() => [])
  split(audio, undefined, events)
  expect(events.at(-1).some(e => e.note === 'A4')).toBe(true)
  expect(practiceSheet('Test', 'Voice', notes)).toContain('0.25         0.60         A4')
})

test('piano softens the attack and fades out at the recording boundary', () => {
  const audio = piano([{ start: 0, end: 1, midi: 69 }], rate)
  const peak = (start, end) => Math.max(...audio.slice(start, end).map(Math.abs))
  expect(peak(0, .003 * rate)).toBeLessThan(peak(.012 * rate, .02 * rate) / 3)
  expect(peak(rate - 16, rate)).toBeLessThan(.001)
})

test('file boundaries do not add instruments to a steady tone', () => {
  const events = names.map(() => [])
  split(Float32Array.from({ length: rate }, (_, i) => .5 * Math.sin(880 * Math.PI * i / rate)), undefined, events)
  const clean = cleanEvents(events, 1)
  expect(names.filter((_, i) => clean[i].length)).toEqual(['Flute'])
  expect(clean.at(-1)[0].end).toBe(1)
})

import { setup, tempo } from '../../song-bloom/settings.js'

test('a series of pure notes has little energy in piano', () => {
  const tune = Float32Array.from({ length: rate * 2 }, (_, i) =>
    .5 * Math.sin(2 * Math.PI * (i < rate ? 440 : 660) * i / rate))
  const parts = split(tune)
  const energy = samples => samples.reduce((sum, x) => sum + x * x, 0)
  expect(energy(parts[2])).toBeLessThan(energy(tune) * .01)
})

test('tempo follows the pulse and playback speed', () => {
  const flux = Array(500).fill(0)
  for (let i = 0; i < 32; i++) flux[Math.round(i * .5 / .032)] = 1
  expect(tempo(flux)).toBeCloseTo(120, -1)
  expect(tempo([0, 0])).toBeNull()
  for (const name of names) for (const model of [0, 1]) {
    expect(setup(name, model, 120, .5, 3)[1]).toContain('60 BPM · 3 beats')
  }
})

test('the spectrum follows pitch, volume and silence', () => {
  const song = Float32Array.from({ length: rate }, (_, i) =>
    i < 5000 ? Math.sin(220 * Math.PI * i / rate) : i < 10000 ? .1 * Math.sin(1760 * Math.PI * i / rate) : 0)
  const low = spectrum(song, .15), high = spectrum(song, .45)
  expect(low.indexOf(Math.max(...low))).toBeLessThan(high.indexOf(Math.max(...high)))
  expect(Math.max(...low)).toBeGreaterThan(Math.max(...high))
  expect(Math.max(...spectrum(song, .9))).toBe(0)
})

import { beatCount } from '../../song-bloom/settings.js'

test('repeated attacks on one key stay on the original timeline', () => {
  const events = names.map(() => [])
  const song = Float32Array.from({ length: rate * 2 }, (_, i) =>
    Math.sin(880 * Math.PI * i / rate) * Math.exp(-8 * ((i / rate) % .25)))
  split(song, undefined, events)
  const melody = cleanEvents(events, 2).at(-1)
  expect(melody).toHaveLength(8)
  melody.forEach((e, i) => expect(Math.abs(e.start - i * .25)).toBeLessThan(.033))
})

test('meter needs recurring accents', () => {
  for (const n of [3, 4]) {
    const flux = Array(600).fill(0)
    for (let i = 0; i < 30; i++) flux[i * 20 + 5] = i % n ? 1 : 3
    expect(beatCount(flux, 93.75)).toBe(n)
    expect(beatCount(flux.map(v => Math.min(1, v)), 93.75)).toBeNull()
  }
})

test('four accented beats stay in groups of four at 120 BPM', () => {
  const flux = []
  const song = Float32Array.from({ length: rate * 14 }, (_, i) => {
    const t = i / rate
    const volume = Math.floor(t * 2) % 4 === 0 ? 1 : .45
    return volume * Math.sin(440 * Math.PI * t) * Math.exp(-35 * (t % .5))
  })
  split(song, undefined, undefined, flux)
  expect(tempo(flux)).toBe(120)
  expect(beatCount(flux, 120)).toBe(4)
})

import { backingTrack, correctBacking } from '../../song-bloom/split.js'

test('backing reduces the lead and preserves bass and rests', () => {
  const bass = i => .25 * Math.sin(2 * Math.PI * 80 * i / rate)
  const song = Float32Array.from({ length: rate }, (_, i) => bass(i) + .5 * Math.sin(880 * Math.PI * i / rate))
  const backing = backingTrack(song, [{ start: 0, end: .5, midi: 69 }])
  expect(backing.length).toBe(song.length)
  for (let i = 1000; i < 7000; i += 50) {
    expect(Math.abs(backing[i] - bass(i))).toBeLessThan(.08)
    expect(backing[i + 8000]).toBeCloseTo(song[i + 8000], 5)
  }
})

test('lead analysis recovers the root under a louder harmonic', () => {
  const song = Float32Array.from({ length: rate }, (_, i) =>
    .2 * Math.sin(440 * Math.PI * i / rate) + .55 * Math.sin(880 * Math.PI * i / rate))
  const events = names.map(() => [])
  split(song, undefined, events)
  expect(events.at(-1).some(e => e.note === 'A4' && e.end - e.start > .8)).toBe(true)
  split(song, undefined, events, [], true)
  expect(events.at(-1).some(e => e.note === 'A3' && e.end - e.start > .8)).toBe(true)
})

test('correcting a pitch matches a full backing render', () => {
  const song = Float32Array.from({ length: rate * 2 }, (_, i) => Math.sin(880 * Math.PI * i / rate))
  const notes = [{ start: .48, end: .96, midi: 69 }, { start: .96, end: 2, midi: 65 }]
  const backing = backingTrack(song, notes)
  notes[0].midi = 70
  correctBacking(song, backing, notes, notes[0])
  const expected = backingTrack(song, notes)
  expect(backing.every((v, i) => Math.abs(v - expected[i]) < .0001)).toBe(true)
})

test('flute lead tracks a high tone through louder bass notes', () => {
  const events = names.map(() => [])
  const song = Float32Array.from({ length: rate * 2 }, (_, i) =>
    .15 * Math.sin(2 * Math.PI * 1175 * i / rate) + .6 * Math.sin(2 * Math.PI * 147 * i / rate))
  split(song, undefined, events, [], 'flute')
  expect(events.at(-1).some(n => n.note === 'D6' && n.end - n.start > 1.8)).toBe(true)
})

test('bridge a missed frame but keep repeats, rests, pitch changes and hits', () => {
  const notes = [[0, .2, 60], [.232, .4, 60], [.4, .6, 60], [.7, .9, 60],
    [.91, 1.1, 61], [1.2, 1.4], [1.42, 1.6]].map(([start, end, midi]) => ({ start, end, midi }))
  expect(cleanEvents([notes], 2)[0]).toEqual([{ ...notes[0], end: .4 }, ...notes.slice(2)])
})
