import * as THREE from 'three'
import { mulberry32 } from '../../utils/random'

/**
 * One texture tile represents 2.4 m of wall: four blocks across and six
 * courses high, so a block is roughly 0.6 × 0.4 m.
 */
const TILE_METRES = 2.4
const COURSES = 6

function paintMottling(ctx, random, x, y, width, height) {
  for (let blob = 0; blob < 10; blob += 1) {
    const blobX = x + random() * width
    const blobY = y + random() * height
    const radius = 12 + random() * width * 0.42
    const light = random() > 0.5
    const gradient = ctx.createRadialGradient(
      blobX,
      blobY,
      1,
      blobX,
      blobY,
      radius,
    )
    gradient.addColorStop(
      0,
      light
        ? `rgba(255, 249, 232, ${0.03 + random() * 0.06})`
        : `rgba(104, 92, 74, ${0.03 + random() * 0.06})`,
    )
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)')
    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.arc(blobX, blobY, radius, 0, Math.PI * 2)
    ctx.fill()
  }
}

function paintBlockGrain(ctx, random, x, y, width, height) {
  for (let speck = 0; speck < 110; speck += 1) {
    const speckX = x + random() * width
    const speckY = y + random() * height
    const dark = random() > 0.55
    ctx.fillStyle = dark
      ? `rgba(74, 64, 50, ${0.03 + random() * 0.08})`
      : `rgba(255, 250, 234, ${0.03 + random() * 0.09})`
    ctx.fillRect(speckX, speckY, 1 + random() * 2, 1 + random() * 2)
  }

  // A few hairline fissures found in real limestone.
  if (random() > 0.62) {
    ctx.strokeStyle = `rgba(86, 74, 58, ${0.1 + random() * 0.08})`
    ctx.lineWidth = 0.8
    ctx.beginPath()
    let crackX = x + random() * width
    let crackY = y + random() * height
    ctx.moveTo(crackX, crackY)
    const steps = 3 + Math.floor(random() * 4)
    for (let step = 0; step < steps; step += 1) {
      crackX += (random() - 0.5) * width * 0.24
      crackY += (random() - 0.3) * height * 0.2
      ctx.lineTo(crackX, crackY)
    }
    ctx.stroke()
  }
}

/**
 * Warm limestone ashlar with recessed joints, mottling, speckle and a
 * matching height map. UVs are expected in metres (as produced by
 * ShapeGeometry), so the returned textures repeat once every 2.4 m.
 */
export function createLimestoneTextures(seed = 4187) {
  const size = 1024
  const random = mulberry32(seed)

  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = size
  colorCanvas.height = size
  const ctx = colorCanvas.getContext('2d')

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bumpCtx = bumpCanvas.getContext('2d')

  // Joint / mortar bed behind the blocks.
  ctx.fillStyle = '#a89b84'
  ctx.fillRect(0, 0, size, size)
  bumpCtx.fillStyle = '#3a3a3a'
  bumpCtx.fillRect(0, 0, size, size)

  const courseHeight = size / COURSES
  const blockWidth = size / 4

  for (let course = 0; course < COURSES; course += 1) {
    const blockY = course * courseHeight
    const offset = course % 2 === 0 ? 0 : blockWidth / 2

    for (let column = -1; column < 4; column += 1) {
      const blockX = offset + column * blockWidth
      const inset = 2.2
      const x = blockX + inset
      const y = blockY + inset
      const width = blockWidth - inset * 2
      const height = courseHeight - inset * 2

      const hue = 37 + random() * 7
      const saturation = 12 + random() * 8
      const lightness = 72 + random() * 9
      ctx.fillStyle = `hsl(${hue} ${saturation}% ${lightness}%)`
      ctx.fillRect(x, y, width, height)

      paintMottling(ctx, random, x, y, width, height)
      paintBlockGrain(ctx, random, x, y, width, height)

      // Light catches the top arris; a soft shade collects at the base.
      ctx.fillStyle = 'rgba(255, 252, 240, 0.32)'
      ctx.fillRect(x, y, width, 1.6)
      ctx.fillStyle = 'rgba(96, 84, 66, 0.22)'
      ctx.fillRect(x, y + height - 2, width, 2)
      ctx.fillStyle = 'rgba(255, 250, 236, 0.1)'
      ctx.fillRect(x, y, 1.4, height)
      ctx.fillStyle = 'rgba(88, 78, 62, 0.16)'
      ctx.fillRect(x + width - 1.6, y, 1.6, height)

      // Height map: blocks stand proud, joints fall away.
      const bumpLevel = 172 + Math.floor(random() * 34)
      bumpCtx.fillStyle = `rgb(${bumpLevel}, ${bumpLevel}, ${bumpLevel})`
      bumpCtx.fillRect(x, y, width, height)
      bumpCtx.fillStyle = 'rgba(255, 255, 255, 0.35)'
      bumpCtx.fillRect(x, y, width, 2)
      bumpCtx.fillStyle = 'rgba(0, 0, 0, 0.32)'
      bumpCtx.fillRect(x, y + height - 2, width, 2)

      for (let speck = 0; speck < 90; speck += 1) {
        const level = 150 + Math.floor(random() * 80)
        bumpCtx.fillStyle = `rgba(${level}, ${level}, ${level}, 0.22)`
        bumpCtx.fillRect(
          x + random() * width,
          y + random() * height,
          1 + random() * 3,
          1 + random() * 3,
        )
      }
    }
  }

  // Broad weathering across the whole tile keeps repeats from reading.
  paintMottling(ctx, random, 0, 0, size, size)

  const map = new THREE.CanvasTexture(colorCanvas)
  map.wrapS = THREE.RepeatWrapping
  map.wrapT = THREE.RepeatWrapping
  map.repeat.set(1 / TILE_METRES, 1 / TILE_METRES)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  map.needsUpdate = true

  const bumpMap = new THREE.CanvasTexture(bumpCanvas)
  bumpMap.wrapS = THREE.RepeatWrapping
  bumpMap.wrapT = THREE.RepeatWrapping
  bumpMap.repeat.copy(map.repeat)
  bumpMap.anisotropy = 8
  bumpMap.needsUpdate = true

  return { map, bumpMap }
}

/** A copy of the stone textures scaled for a floor plane's 0..1 UVs. */
export function clonePavingTextures(textures, repeatX = 16, repeatY = 9) {
  const map = textures.map.clone()
  map.needsUpdate = true
  map.repeat.set(repeatX, repeatY)

  const bumpMap = textures.bumpMap.clone()
  bumpMap.needsUpdate = true
  bumpMap.repeat.set(repeatX, repeatY)

  return { map, bumpMap }
}
