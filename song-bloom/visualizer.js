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
    ctx.clearRect(0, 0, width, height)
    if (style.value === 'wave') return waveform(time)
    if (style.value === 'ridge') return views.mountains(samples, time, reset)
    const levels = spectrum(samples, time)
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

  let lastSpectrum = 'retro'
  style.onchange = () => {
    if (style.value !== 'wave') lastSpectrum = style.value
    canvas.dataset.style = style.value
    toggle.setAttribute('aria-pressed', String(style.value === 'wave'))
    canvas.setAttribute('aria-label', style.selectedOptions[0].textContent)
    draw(previous, true)
  }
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
