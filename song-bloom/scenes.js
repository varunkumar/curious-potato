import { spectrum } from './split.js'

export function scenes(ctx) {
  const { width, height } = ctx.canvas
  const colors = ctx.createLinearGradient(0, 0, width, 0)
  ;['#ff899e', '#ffd27f', '#94f5d7', '#b59bff'].forEach((color, i) => colors.addColorStop(i / 3, color))

  function bloom(levels) {
    ctx.fillStyle = colors
    const spacing = width / levels.length
    levels.forEach((level, i) => {
      const h = 8 + level * (height - 36)
      const x = spacing * (i + .5)
      ctx.beginPath()
      ctx.roundRect(x - 5, (height - h) / 2, 10, h, 5)
      ctx.globalAlpha = .45 + .55 * level
      ctx.fill()
      if (level > .15) {
        ctx.beginPath()
        ctx.arc(x, (height - h) / 2 - 8, 2.5, 0, 2 * Math.PI)
        ctx.fill()
      }
    })
    ctx.globalAlpha = 1
  }

  // Cache slices by song time so the terrain also works after a seek.
  const history = new Map()
  function mountains(samples, time, reset) {
    if (reset) history.clear()
    const frame = Math.floor(time * 16)
    for (const index of history.keys()) if (index < frame - 16 || index > frame) history.delete(index)
    for (let i = 16; i >= 0; i--) {
      const index = frame - i
      if (!history.has(index)) history.set(index, spectrum(samples, index / 16))
      const scale = 1 / (1 + i * .082)
      const y = height * (.95 - (1 - scale) * 1.12)
      ctx.beginPath()
      history.get(index).forEach((v, j) => {
        const x = width * (.5 + (j / 55 - .5) * scale)
        ctx.lineTo(x, y - v * 102 * scale)
      })
      ctx.strokeStyle = 'hsl(' + (164 + 9 * i) + ' 92% 72%)'
      ctx.lineWidth = 1.6
      ctx.stroke()
      ctx.lineTo(width * (.5 + scale / 2), height)
      ctx.lineTo(width * (.5 - scale / 2), height)
      ctx.fillStyle = 'rgba(22,17,55,.85)'
      ctx.fill()
    }
  }

  function orbit(levels, time) {
    const points = Array.from(levels, (value, i) => {
      const angle = i * 2 * Math.PI / levels.length + time * .28
      const depth = Math.sin(angle)
      const scale = 1 / (1 - depth * .24)
      return { value, depth, scale, x: width / 2 + 315 * Math.cos(angle) * scale,
        y: height * .55 + 39 * depth * scale, hue: 155 + i * 3.6 }
    })
    for (const p of points.sort((a, b) => a.depth - b.depth)) {
      const h = (5 + 58 * p.value) * p.scale
      ctx.fillStyle = 'hsl(' + p.hue + ' 85% ' + (56 + p.depth * 16) + '%)'
      ctx.beginPath()
      ctx.roundRect(p.x - 7 * p.scale, p.y - h, 14 * p.scale, h * 1.35, 6)
      ctx.fill()
      ctx.fillStyle = '#fff9'
      ctx.beginPath()
      ctx.ellipse(p.x, p.y - h + 2, 6 * p.scale, 2, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  return { bloom, mountains, orbit }
}
