import { createSpud } from '../shared/spud.js'
import { scenes } from './scenes.js'
import { rate, spectrum } from './split.js'

export function visualizer(canvas) {
  const ctx = canvas.getContext('2d')
  const views = scenes(ctx)
  const style = document.querySelector('#style')
  const toggle = canvas.parentElement
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const { width, height } = canvas
  const rows = 24
  const step = height / rows
  let samples, previous
  let bars, peaks, hold

  const spud = createSpud({ calm: true })
  let energy = 0
  function dance(levels, time, dt) {
    const peak = Math.max(...levels)
    energy = Math.max(peak, energy - dt * 2)
    const sway = Math.sin(time * 5) * energy
    const lift = energy * (.65 + .35 * Math.cos(time * 10))
    const middle = width / 2
    ctx.save()
    ctx.translate(middle, 0)
    for (let i = 0; i < levels.length; i++) {
      const level = levels[i]
      const x = (i % 2 ? 1 : -1) * (180 + Math.floor(i / 2) * 9)
      const h = 8 + level * 260
      ctx.fillStyle = ['#ff9cb6', '#ffc675', '#aff8dd'][Math.floor(i / 20)]
      ctx.fillRect(x - 3, 224 - h / 2, 6, h)
    }
    ctx.fillStyle = '#180f3666'
    ctx.beginPath()
    ctx.ellipse(0, 390, 118 - 24 * lift, 17, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.translate(24 * sway, 264 - 44 * lift)
    ctx.rotate(sway * .16)
    spud.react(lift)
    spud.lookAt(180 * sway, -60 * lift)
    spud.draw(ctx, { x: 0, y: 0, r: 112 })
    ctx.restore()
  }

  function waveform(time) {
    const start = Math.round(time * rate) - 128
    ctx.fillStyle = '#8dfd7d'
    let last
    for (let i = 0; i < 256; i++) {
      const value = Math.max(-1, Math.min(1, samples[start + i] || 0))
      const y = Math.round((1 - value) * (height - 4) / 8) * 4
      last ??= y
      ctx.fillRect(i * width / 256, Math.min(last, y), width / 256, Math.abs(last - y) + 4)
      last = y
    }
  }

  function draw(time, reset = false) {
    if (!samples || (!reset && (reduced.matches || Math.abs(time - previous) < .016))) return
    const dt = time - previous
    previous = time
    ctx.clearRect(0, 0, width, canvas.height)
    if (style.value === 'wave') return waveform(time)
    if (style.value === 'ridge') return views.mountains(samples, time, reset)
    const levels = spectrum(samples, time)
    if (style.value === 'spud') {
      if (reset || dt < 0 || dt > .15) energy = 0
      return dance(levels, time, reset || dt < 0 ? 0 : dt)
    }
    if (style.value === 'bloom') return views.bloom(levels)
    if (style.value === 'orbit') return views.orbit(levels, time)
    if (reset || !bars || dt < 0 || dt > .15) {
      bars = levels.slice()
      peaks = levels.slice()
      hold = levels.map(() => time + .18)
    }
    const spacing = width / bars.length
    for (let i = 0; i < bars.length; i++) {
      bars[i] = Math.max(levels[i], bars[i] - 2.4 * (reset ? 0 : dt))
      if (bars[i] >= peaks[i]) {
        peaks[i] = bars[i]
        hold[i] = time + .18
      } else if (time > hold[i]) {
        peaks[i] = Math.max(bars[i], peaks[i] - dt * .95)
      }
      const x = i * spacing + 2
      for (let j = 0; j < rows; j++) {
        ctx.fillStyle = j >= bars[i] * rows ? '#101b18'
          : j >= 20 ? '#ff4735' : j >= 16 ? '#ffda35' : j >= 12 ? '#b8fa30' : '#39ee59'
        ctx.fillRect(x, height - (j + 1) * step, spacing - 4, step - 2)
      }
      if (peaks[i] > 0) {
        ctx.fillStyle = '#e8ffcf'
        ctx.fillRect(x, height - Math.ceil(peaks[i] * rows) * step, spacing - 4, 3)
      }
    }
  }

  let lastSpectrum = style.value
  style.onchange = () => {
    if (style.value !== 'wave') lastSpectrum = style.value
    canvas.height = style.value === 'spud' ? width / 2 : height
    canvas.dataset.style = style.value
    toggle.setAttribute('aria-pressed', String(style.value === 'wave'))
    canvas.setAttribute('aria-label', style.selectedOptions[0].textContent)
    draw(previous, true)
  }
  style.onchange()
  toggle.onclick = () => {
    style.value = style.value === 'wave' ? lastSpectrum : 'wave'
    style.onchange()
  }
  return {
    draw,
    load(data, time) {
      samples = data
      draw(time, true)
    }
  }
}
