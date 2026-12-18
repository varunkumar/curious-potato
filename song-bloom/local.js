export async function readLocal(file, recording) {
  if (file.size > 5_000_000) throw Error('File too large')
  const data = JSON.parse(await file.text())
  const hash = await crypto.subtle.digest('SHA-256', await recording.arrayBuffer())
  const hex = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('')
  if (data.sha256 !== hex) throw Error('Wrong recording')
  const labels = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')
  const tracks = {}
  for (const id of ['melodia', 'hybrid']) {
    let last = 0
    tracks[id] = data[id].map(([start, end, midi]) => {
      if (!Number.isFinite(start) || !Number.isFinite(end) || start < last || end - start <= .06 ||
          !Number.isInteger(midi) || midi < 21 || midi > 108) throw Error('Invalid note')
      last = end
      return { start, end, midi, note: labels[midi % 12] + (Math.floor(midi / 12) - 1) }
    })
  }
  return tracks
}
