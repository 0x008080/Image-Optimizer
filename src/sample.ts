// "Try a sample": draws a neon cityscape into a big PNG, so the tool can be tried
// without your own files. Generated on the fly, so the repo doesn't carry a large image.
export async function makeSampleImage(): Promise<File> {
  const w = 2400
  const h = 1600
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!

  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#0d0d14')
  sky.addColorStop(0.55, '#3a0f4a')
  sky.addColorStop(1, '#ff2e88')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)

  // Sun with horizontal cut-outs.
  const sun = ctx.createLinearGradient(0, 380, 0, 1000)
  sun.addColorStop(0, '#2de2e6')
  sun.addColorStop(1, '#ff2e88')
  ctx.fillStyle = sun
  ctx.beginPath()
  ctx.arc(w / 2, 900, 420, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#3a0f4a'
  for (let y = 760, gap = 6; y < 1000; y += 46, gap += 5) ctx.fillRect(0, y, w, gap)

  // Skyline with lit windows (seeded so every sample is identical).
  let seed = 7
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let x = 0; x < w; ) {
    const bw = 80 + rand() * 140
    const bh = 250 + rand() * 650
    ctx.fillStyle = '#0d0d14'
    ctx.fillRect(x, h - bh, bw, bh)
    for (let wy = h - bh + 20; wy < h - 20; wy += 28) {
      for (let wx = x + 12; wx < x + bw - 16; wx += 22) {
        if (rand() < 0.35) {
          ctx.fillStyle = rand() < 0.5 ? '#2de2e6' : '#ff2e88'
          ctx.fillRect(wx, wy, 8, 12)
        }
      }
    }
    x += bw + 6
  }

  // Fine grain, like a photo, so the encoders have something realistic to chew on.
  const pixels = ctx.getImageData(0, 0, w, h)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const n = (rand() - 0.5) * 18
    pixels.data[i] += n
    pixels.data[i + 1] += n
    pixels.data[i + 2] += n
  }
  ctx.putImageData(pixels, 0, 0)

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Couldn’t create the sample.'))), 'image/png'),
  )
  return new File([blob], 'neon-city-sample.png', { type: 'image/png' })
}
