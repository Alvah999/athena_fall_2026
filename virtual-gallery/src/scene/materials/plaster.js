import * as THREE from 'three'
import { mulberry32 } from '../../utils/random'

/**
 * Matte ivory plaster: almost no pattern, just the soft cloudy unevenness of
 * hand-finished lime plaster and its faint trowel relief.
 */
export function createPlasterTextures(seed = 7021) {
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

  ctx.fillStyle = '#e8e1d2'
  ctx.fillRect(0, 0, size, size)
  bumpCtx.fillStyle = '#808080'
  bumpCtx.fillRect(0, 0, size, size)

  // Broad soft clouds: where the plaster was floated and polished.
  for (let cloud = 0; cloud < 70; cloud += 1) {
    const x = random() * size
    const y = random() * size
    const radius = 30 + random() * 130
    const light = random() > 0.5
    const gradient = ctx.createRadialGradient(x, y, 2, x, y, radius)
    gradient.addColorStop(
      0,
      light
        ? `rgba(255, 253, 244, ${0.02 + random() * 0.04})`
        : `rgba(196, 185, 164, ${0.02 + random() * 0.05})`,
    )
    gradient.addColorStop(1, 'rgba(232, 225, 210, 0)')
    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()

    const bumpGradient = bumpCtx.createRadialGradient(x, y, 2, x, y, radius)
    bumpGradient.addColorStop(
      0,
      light ? 'rgba(150, 150, 150, 0.2)' : 'rgba(110, 110, 110, 0.2)',
    )
    bumpGradient.addColorStop(1, 'rgba(128, 128, 128, 0)')
    bumpCtx.fillStyle = bumpGradient
    bumpCtx.beginPath()
    bumpCtx.arc(x, y, radius, 0, Math.PI * 2)
    bumpCtx.fill()
  }

  // Faint trowel sweeps.
  for (let sweep = 0; sweep < 90; sweep += 1) {
    const y = random() * size
    const length = size * (0.1 + random() * 0.5)
    const x = random() * (size - length)
    ctx.strokeStyle = `rgba(255, 252, 242, ${0.015 + random() * 0.03})`
    ctx.lineWidth = 1 + random() * 5
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(
      x + length / 2,
      y + (random() - 0.5) * 12,
      x + length,
      y + (random() - 0.5) * 6,
    )
    ctx.stroke()
  }

  // Fine mineral grain.
  for (let speck = 0; speck < 2600; speck += 1) {
    const x = random() * size
    const y = random() * size
    const dark = random() > 0.5
    ctx.fillStyle = dark
      ? `rgba(180, 168, 146, ${0.02 + random() * 0.04})`
      : `rgba(255, 252, 242, ${0.02 + random() * 0.05})`
    ctx.fillRect(x, y, 1, 1)
  }

  const map = new THREE.CanvasTexture(colorCanvas)
  map.wrapS = THREE.RepeatWrapping
  map.wrapT = THREE.RepeatWrapping
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  map.needsUpdate = true

  const bumpMap = new THREE.CanvasTexture(bumpCanvas)
  bumpMap.wrapS = THREE.RepeatWrapping
  bumpMap.wrapT = THREE.RepeatWrapping
  bumpMap.anisotropy = 8
  bumpMap.needsUpdate = true

  return { map, bumpMap }
}
