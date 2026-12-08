import * as THREE from 'three'
import { mulberry32 } from '../../utils/random'

/**
 * Weathered cast bronze: a warm metal ground, brushed grain, darker patina
 * blooms and a little green oxidisation, plus a matching height map for the
 * relief. A 512 tile maps once across a door leaf.
 */
export function createBronzeTextures(seed = 9137) {
  const size = 512
  const random = mulberry32(seed)

  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = size
  colorCanvas.height = size
  const ctx = colorCanvas.getContext('2d')

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bumpCtx = bumpCanvas.getContext('2d')

  const ground = ctx.createLinearGradient(0, 0, size, size)
  ground.addColorStop(0, '#7a623d')
  ground.addColorStop(0.45, '#8d7047')
  ground.addColorStop(0.72, '#735c38')
  ground.addColorStop(1, '#654f30')
  ctx.fillStyle = ground
  ctx.fillRect(0, 0, size, size)

  bumpCtx.fillStyle = '#808080'
  bumpCtx.fillRect(0, 0, size, size)

  // Horizontal brushed grain, as if the leaves were cast and planished.
  for (let line = 0; line < 620; line += 1) {
    const y = random() * size
    const length = size * (0.18 + random() * 0.82)
    const x = random() * (size - length)
    const light = random() > 0.5
    ctx.strokeStyle = light
      ? `rgba(236, 205, 148, ${0.02 + random() * 0.06})`
      : `rgba(48, 34, 18, ${0.02 + random() * 0.07})`
    ctx.lineWidth = 0.6 + random() * 1.4
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + length, y + (random() - 0.5) * 2)
    ctx.stroke()

    const bumpShade = light ? 190 : 110
    bumpCtx.strokeStyle = `rgba(${bumpShade}, ${bumpShade}, ${bumpShade}, 0.16)`
    bumpCtx.lineWidth = 1
    bumpCtx.beginPath()
    bumpCtx.moveTo(x, y)
    bumpCtx.lineTo(x + length, y)
    bumpCtx.stroke()
  }

  // Patina blooms: irregular darker islands with a green cast.
  for (let bloom = 0; bloom < 46; bloom += 1) {
    const x = random() * size
    const y = random() * size
    const radius = 18 + random() * 74
    const gradient = ctx.createRadialGradient(x, y, 2, x, y, radius)
    const green = random() > 0.4
    gradient.addColorStop(
      0,
      green
        ? `rgba(62, 82, 62, ${0.1 + random() * 0.14})`
        : `rgba(44, 34, 20, ${0.1 + random() * 0.16})`,
    )
    gradient.addColorStop(1, 'rgba(60, 52, 34, 0)')
    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()

    const bumpGradient = bumpCtx.createRadialGradient(x, y, 2, x, y, radius)
    bumpGradient.addColorStop(0, 'rgba(90, 90, 90, 0.35)')
    bumpGradient.addColorStop(1, 'rgba(90, 90, 90, 0)')
    bumpCtx.fillStyle = bumpGradient
    bumpCtx.beginPath()
    bumpCtx.arc(x, y, radius, 0, Math.PI * 2)
    bumpCtx.fill()
  }

  // Water streaks running down from the top edge.
  for (let streak = 0; streak < 18; streak += 1) {
    const x = random() * size
    const length = size * (0.2 + random() * 0.7)
    const width = 1 + random() * 3.5
    const streakGradient = ctx.createLinearGradient(0, 0, 0, length)
    streakGradient.addColorStop(0, 'rgba(58, 66, 48, 0.16)')
    streakGradient.addColorStop(1, 'rgba(58, 66, 48, 0)')
    ctx.fillStyle = streakGradient
    ctx.fillRect(x, 0, width, length)
  }

  // Fine pitting and polish highlights.
  for (let speck = 0; speck < 2400; speck += 1) {
    const x = random() * size
    const y = random() * size
    const light = random() > 0.5
    ctx.fillStyle = light
      ? `rgba(244, 218, 166, ${0.02 + random() * 0.09})`
      : `rgba(36, 26, 14, ${0.03 + random() * 0.1})`
    ctx.fillRect(x, y, 1 + random() * 1.6, 1 + random() * 1.6)
  }

  const map = new THREE.CanvasTexture(colorCanvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  map.needsUpdate = true

  const bumpMap = new THREE.CanvasTexture(bumpCanvas)
  bumpMap.anisotropy = 8
  bumpMap.needsUpdate = true

  return { map, bumpMap }
}
