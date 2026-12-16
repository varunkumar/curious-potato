import { rate } from './split.js'
import { piano } from './practice.js'
import { encodeWav } from '../shared/wav.js'

export function comparison(player, analysis) {
  const panel = document.querySelector('#compare')
  const start = document.querySelector('#start')
  const clips = document.querySelector('#clips')
  const preview = new Audio()
  let song, active, url

  function stop() {
    preview.pause()
    if (active) {
      active.textContent = '▶'
      active.setAttribute('aria-pressed', 'false')
      active = null
    }
    if (url) URL.revokeObjectURL(url)
    url = null
  }
  preview.onended = stop
  function refresh() {
    stop()
    clips.replaceChildren()
    if (!panel.open || !song) return
    const original = song.parts.at(-1)
    const duration = original.length / rate
    const from = Math.min(Math.max(0, duration - .1), Math.max(0, Number(start.value)))
    const until = Math.min(duration, from + 5)
    start.value = from.toFixed(1)
    document.querySelector('#interval').textContent = from.toFixed(1) + ' – ' + until.toFixed(1) + ' s'
    const offset = Math.round(from * rate), end = Math.round(until * rate)
    const options = [new Option('Original', ''), ...analysis.options]
    for (const option of options) {
      const events = song.alternatives[option.value]?.filter(e => e.end > from && e.start < until)
      const row = document.createElement('div')
      const button = document.createElement('button')
      button.textContent = '▶'
      button.setAttribute('aria-label', 'Compare ' + option.text)
      button.setAttribute('aria-pressed', 'false')
      const name = document.createElement('strong')
      name.textContent = option.text
      const notes = document.createElement('span')
      const covered = events?.reduce((s, e) => s + Math.min(e.end, until) - Math.max(e.start, from), 0)
      notes.textContent = events ? (events.map(e => e.note).join('  ') || 'No notes') : 'Recording'
      const length = document.createElement('small')
      length.textContent = events ? covered.toFixed(1) + ' s of notes' : 'Normal speed'
      button.onclick = async () => {
        const playing = active === button
        stop()
        if (playing) return
        player.pause()
        active = button
        button.textContent = 'Ⅱ'
        button.setAttribute('aria-pressed', 'true')
        const samples = events ? piano(events.map(e => ({
          ...e, start: Math.max(0, e.start - from), end: Math.min(until, e.end) - from
        })), end - offset) : original.subarray(offset, end)
        url = URL.createObjectURL(new Blob([encodeWav(samples, rate)], { type: 'audio/wav' }))
        preview.src = url
        try { await preview.play() } catch {
          if (active === button) stop()
        }
      }
      row.append(button, name, notes, length)
      clips.append(row)
    }
  }
  function sync() {
    start.value = player.currentTime.toFixed(1)
    refresh()
  }
  panel.querySelector('summary').onclick = () => {
    if (!panel.open) start.value = player.currentTime.toFixed(1)
  }
  panel.ontoggle = refresh
  start.onchange = refresh
  document.querySelector('#sync').onclick = sync
  return { stop, refresh, load(data) {
    stop()
    panel.open = false
    clips.replaceChildren()
    song = data
  } }
}
