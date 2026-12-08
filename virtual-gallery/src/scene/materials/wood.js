import * as THREE from 'three'

/** Deterministic PRNG so the floor looks the same on every reload. */
function mulberry32(seed) {
  let a = seed >>> 0
  return function random() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Procedural oak flooring: four planks per tile with grain, knots, butt
 * joints and shadowed seams. Repeating this tile over the hall floor keeps
 * the build asset-free while still reading as real timber.
 */
export function createWoodFloorTexture() {
  const size = 1024
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size

  const ctx = canvas.getContext('2d')
  const random = mulberry32(20261208)
  const plankCount = 4
  const plankWidth = size / plankCount

  ctx.fillStyle = '#412a19'
  ctx.fillRect(0, 0, size, size)

  for (let plank = 0; plank < plankCount; plank += 1) {
    const x = plank * plankWidth

    // Each plank gets its own tone so the floor does not look printed.
    const hue = 22 + random() * 5
    const saturation = 30 + random() * 9
    const lightness = 23 + random() * 8
    ctx.fillStyle = `hsl(${hue} ${saturation}% ${lightness}%)`
    ctx.fillRect(x, 0, plankWidth, size)

    // Long grain, running down the length of each plank.
    const grainLines = 16 + Math.floor(random() * 8)
    for (let line = 0; line < grainLines; line += 1) {
      const baseX = x + 5 + random() * (plankWidth - 10)
      const amplitude = 1.5 + random() * 4.5
      const phase = random() * Math.PI * 2
      ctx.strokeStyle = `rgba(38, 22, 10, ${0.05 + random() * 0.09})`
      ctx.lineWidth = 0.7 + random() * 1.5
      ctx.beginPath()

      for (let y = -8; y <= size + 8; y += 12) {
        const wobble = Math.sin((y / size) * Math.PI * 2 + phase) * amplitude
        if (y === -8) ctx.moveTo(baseX + wobble, y)
        else ctx.lineTo(baseX + wobble, y)
      }
      ctx.stroke()
    }

    // A few knots per tile.
    if (random() > 0.45) {
      const knotX = x + plankWidth * (0.25 + random() * 0.5)
      const knotY = random() * size
      const radiusX = 4 + random() * 7
      const radiusY = 10 + random() * 16
      const gradient = ctx.createRadialGradient(
        knotX,
        knotY,
        1,
        knotX,
        knotY,
        Math.max(radiusX, radiusY),
      )
      gradient.addColorStop(0, 'rgba(32, 18, 8, 0.55)')
      gradient.addColorStop(0.55, 'rgba(52, 31, 16, 0.24)')
      gradient.addColorStop(1, 'rgba(52, 31, 16, 0)')

      ctx.save()
      ctx.translate(knotX, knotY)
      ctx.rotate((random() - 0.5) * 0.35)
      ctx.fillStyle = gradient
      ctx.beginPath()
      ctx.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    // Dark seam between planks.
    ctx.fillStyle = 'rgba(22, 12, 5, 0.62)'
    ctx.fillRect(x, 0, 2, size)

    // Natural butt joint, staggered between planks.
    const jointY = Math.floor(random() * size)
    ctx.fillStyle = 'rgba(22, 12, 5, 0.5)'
    ctx.fillRect(x, jointY, plankWidth, 2)
    ctx.fillStyle = 'rgba(255, 226, 186, 0.05)'
    ctx.fillRect(x, jointY + 2, plankWidth, 1)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  // 10 tiles across 12 m = 40 planks (~0.3 m each); 4 m of length per tile.
  texture.repeat.set(10, 50)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true

  return texture
}
