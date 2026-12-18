import { readLocal } from './local.js'
import { comparison } from './comparison.js'
import { visualizer } from './visualizer.js'
import { setup } from './settings.js'
import { piano, practiceSheet } from './practice.js'
import { mountHome } from '../shared/buttons.js'
import { mountHelp } from '../shared/help.js'
import { encodeWav } from '../shared/wav.js'
import { names, rate, correctBacking } from './split.js'
import { sections, experimental } from './help.js'

const find = selector => document.querySelector(selector)
const [mode, part, speed, keyboard, meter] = ['Mode', 'Part', 'Speed', 'Keyboard', 'Practice beats per bar']
  .map(name => find('select[aria-label="' + name + '"]'))
const analysis = find('#analysis')
const listen = find('#listen'), preview = find('#preview')
const backing = find('#backing'), bpm = find('#bpm')
const audio = find('audio'), roll = find('#roll'), status = find('output')
const input = find('.source input[type=file]'), keys = find('#keys')
find('#compare').hidden = !experimental
const compare = experimental ? comparison(audio, analysis) : null
mountHome()
mountHelp({ title: 'How to play Song Bloom', sections, onOpen: () => { audio.pause(); compare?.stop() } })
names.slice(0, 6).forEach((_, i) => {
  find('#flower').insertAdjacentHTML('beforeend', '<i style="--i:' + i + '"></i>')
})

const labels = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')
for (const name of labels) {
  const key = document.createElement('span')
  key.textContent = name
  keys.append(key)
}
const editMode = find('#editMode'), dialog = find('#pitchDialog'), pitch = find('#pitch')
for (let midi = 21; midi <= 108; midi++) {
  pitch.add(new Option(labels[midi % 12] + (Math.floor(midi / 12) - 1), midi))
}
editMode.onchange = () => audio.pause()
function editPitch(event) {
  audio.pause()
  pitch.value = event.midi
  find('#when').textContent = event.note + ' · ' + event.start.toFixed(2) + 's'
  dialog.returnValue = ''
  dialog.onclose = () => {
    if (dialog.returnValue !== 'apply' || Number(pitch.value) === event.midi) return
    event.midi = Number(pitch.value)
    event.note = pitch.selectedOptions[0].text
    const source = result.parts.at(-1)
    // Rebuild just the affected windows with the same frame alignment.
    correctBacking(source, result.backing, list, event)
    compare?.refresh()
    list = null
    audio.currentTime = event.start
    mode.onchange()
  }
  dialog.showModal()
}
const display = visualizer(find('#spectrum'))
let result, list, active, frame
function follow(force = false) {
  const time = audio.currentTime
  const index = list?.findIndex(e => e.start <= time && e.end > time) ?? -1
  if (!force && index === active) return
  active = index
  const note = list?.[index]?.note || '♪'
  find('#now').textContent = note
  for (const key of keys.children) key.classList.toggle('lit', key.textContent === note.slice(0, -1))
  roll.querySelector('.active')?.classList.remove('active')
  const card = roll.children[index]
  if (card) {
    card.classList.add('active')
    roll.scrollLeft = card.offsetLeft - roll.clientWidth / 2 + card.offsetWidth / 2
  }
}
function tick() {
  follow()
  display.draw(audio.currentTime)
  if (!audio.paused) frame = requestAnimationFrame(tick)
}
audio.onplay = () => {
  compare?.stop()
  cancelAnimationFrame(frame)
  tick()
}
audio.onpause = () => cancelAnimationFrame(frame)
audio.onseeked = () => {
  display.draw(audio.currentTime, true)
  follow()
}
function updateSetup() {
  const name = mode.value === 'extract' ? names[part.value] : 'Piano'
  const lines = setup(name, keyboard.selectedIndex, (bpm.validity.valid && bpm.valueAsNumber) || result.bpm, Number(speed.value), meter.value || result.beats)
  find('#settings').textContent = lines.join('\n')
  find('#estimate').textContent = (result.bpm ? 'Estimated song tempo ' + result.bpm + ' BPM' : 'No steady pulse found')
    + (bpm.value && bpm.validity.valid ? ' · Manual tempo' : '')
    + (meter.value ? ' · Manual meter' : result.beats ? ' · Estimated meter' : ' · No clear accents')
}
bpm.oninput = keyboard.onchange = meter.onchange = updateSetup
speed.onchange = () => {
  audio.defaultPlaybackRate = audio.playbackRate = Number(speed.value)
  updateSetup()
}
listen.onchange = backing.onchange = mode.onchange = part.onchange = () => {
  listen.hidden = mode.value === 'extract'
  const render = !listen.hidden && preview.checked
  part.hidden = mode.value !== 'extract'
  const index = part.hidden ? names.length : Number(part.value)
  const sameNotes = list === result.events[index]
  list = result.events[index]
  find('#edit').hidden = !part.hidden || !list.length
  if (!part.hidden) editMode.checked = false
  const source = result.parts[index]
  const backingOnly = !listen.hidden && find('#accompaniment').checked
  find('#save-track').hidden = !backingOnly || !result.backing
  const samples = backingOnly ? result.backing : render ? piano(list, source.length) : source
  backing.hidden = !render
  if (render && backing.value !== 'solo') {
    const track = backing.value === 'track' ? result.backing
      : backing.value === 'song' ? source : result.parts[4]
    for (let i = 0; i < samples.length; i++) samples[i] = .72 * samples[i] + .38 * track[i]
  }
  const time = audio.currentTime || 0
  const playing = !audio.paused
  audio.pause()
  URL.revokeObjectURL(audio.src)
  audio.src = URL.createObjectURL(new Blob([encodeWav(samples, rate)], { type: 'audio/wav' }))
  display.load(samples, time)
  audio.currentTime = time
  speed.onchange()
  if (sameNotes) {
    follow(true)
    if (playing) audio.play()
    return
  }
  roll.replaceChildren()
  for (const event of list) {
    const card = document.createElement('button')
    card.innerHTML = event.note + '<small>' + event.start.toFixed(2) + 's</small>'
    card.setAttribute('aria-label', 'Play ' + event.note + ' at ' + event.start.toFixed(2))
    card.onclick = () => {
      if (editMode.checked) return editPitch(event)
      audio.currentTime = event.start
      audio.play()
    }
    roll.append(card)
  }
  if (!list.length) roll.textContent = 'No clear notes detected'
  follow(true)
  if (playing) audio.play()
}
find('#wav').onclick = () => {
  const link = document.createElement('a')
  const wav = new Blob([encodeWav(result.backing, rate)], { type: 'audio/wav' })
  link.href = URL.createObjectURL(wav)
  link.download = input.files[0].name.replace(/\.[^.]+$/, '') + ' - Backing.wav'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}
find('#txt').onclick = () => {
  const link = document.createElement('a')
  const song = input.files[0].name
  const label = part.hidden ? 'Melody' : names[part.value]
  const sheet = practiceSheet(song, label, list) + '\n' + keyboard.value + '\n'
    + find('#settings').textContent + '\n' + find('#estimate').textContent + '\n'
  link.href = URL.createObjectURL(new Blob([sheet], { type: 'text/plain;charset=utf-8' }))
  link.download = song.replace(/\.[^.]+$/, '') + ' - ' + label + '.txt'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
const localInput = find('#import input')
let local = {}
input.onchange = () => {
  local = {}
  for (const option of analysis.querySelectorAll('[data-local]')) option.remove()
  find('#import').hidden = true
  return analysis.onchange()
}
localInput.onchange = async () => {
  const file = localInput.files[0]
  if (!file) return
  analysis.disabled = input.disabled = localInput.disabled = true
  try {
    local = await readLocal(file, input.files[0])
    if (!analysis.querySelector('[data-local]')) {
      for (const [id, name] of [['melodia', 'MELODIA'], ['hybrid', 'Basic Pitch + MELODIA']]) {
        const option = new Option(name, id)
        option.dataset.local = ''
        analysis.add(option)
      }
    }
    analysis.value = 'hybrid'
    await analysis.onchange()
  } catch {
    status.textContent = 'Cannot import notes. Use the Song Bloom JSON for this recording.'
  } finally {
    localInput.value = ''
    analysis.disabled = input.disabled = localInput.disabled = false
  }
}
analysis.onchange = async () => {
  const file = input.files[0]
  if (!file) return
  audio.pause()
  find('#filename').textContent = file.name
  analysis.disabled = input.disabled = localInput.disabled = true
  find('section').hidden = true
  compare?.load(null)
  result = null
  status.textContent = 'Reading song…'
  let worker
  try {
    const decoder = new OfflineAudioContext(1, 1, rate)
    const buffer = await decoder.decodeAudioData(await file.arrayBuffer())
    const mono = new Float32Array(buffer.length)
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const samples = buffer.getChannelData(c)
      for (let i = 0; i < mono.length; i++) mono[i] += samples[i] / buffer.numberOfChannels
    }
    let side = null
    if (buffer.numberOfChannels === 2) {
      const left = buffer.getChannelData(0), right = buffer.getChannelData(1)
      side = new Float32Array(buffer.length)
      for (let i = 0; i < side.length; i++) side[i] = (left[i] - right[i]) / 2
    }
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
    result = await new Promise((resolve, reject) => {
      worker.onerror = reject
      worker.onmessage = ({ data }) => {
        if (typeof data === 'number') status.textContent = 'Finding notes · ' + Math.round(data * 100) + '%'
        else resolve(data)
      }
      const buffers = [mono.buffer]
      if (side) buffers.push(side.buffer)
      worker.postMessage({ samples: mono, side, local, analysis: analysis.value }, buffers)
    })
    result.alternatives[analysis.value] = result.events.at(-1)
    compare?.load(result)
    bpm.value = meter.value = ''
    editMode.checked = false
    mode.value = 'learn'
    listen.querySelector('input').checked = true
    backing.value = 'solo'
    find('#accompaniment').disabled = !result.backing
    backing.querySelector('[value="track"]').disabled = !result.backing
    part.replaceChildren()
    names.forEach((name, i) => {
      if (result.events[i].length) part.add(new Option(name, i))
    })
    mode.options[1].disabled = !part.length
    status.textContent = result.backing ? 'Estimated notes · One pitch at a time'
      : 'No clear melody for a backing track'
    find('#import').hidden = !experimental
    find('section').hidden = false
    URL.revokeObjectURL(audio.src)
    audio.removeAttribute('src')
    audio.load()
    part.onchange()
  } catch {
    status.textContent = 'Could not read this song. Try a shorter MP3 or WAV file.'
    input.value = ''
  } finally {
    worker?.terminate()
    analysis.disabled = input.disabled = localInput.disabled = false
  }
}
