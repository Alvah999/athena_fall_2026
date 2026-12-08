import * as THREE from 'three'

/**
 * A soft warm pool used on the pavement outside the doors while they open.
 * The gradient is brightest at the door edge and fades to nothing outward.
 */
export function createGroundSpillTexture() {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  const gradient = ctx.createRadialGradient(
    size / 2,
    size * 0.12,
    6,
    size / 2,
    size * 0.12,
    size * 0.95,
  )
  gradient.addColorStop(0, 'rgba(255, 226, 176, 0.9)')
  gradient.addColorStop(0.35, 'rgba(255, 214, 158, 0.44)')
  gradient.addColorStop(0.7, 'rgba(255, 203, 140, 0.12)')
  gradient.addColorStop(1, 'rgba(255, 200, 130, 0)')

  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

/** A broad elliptical halo for the softly lit wall at the end of the hall. */
export function createWallGlowTexture() {
  const width = 512
  const height = 256
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')

  ctx.save()
  ctx.translate(width / 2, height / 2)
  ctx.scale(1, height / width)
  const gradient = ctx.createRadialGradient(0, 0, 8, 0, 0, width / 2)
  gradient.addColorStop(0, 'rgba(255, 229, 178, 0.6)')
  gradient.addColorStop(0.42, 'rgba(255, 220, 160, 0.28)')
  gradient.addColorStop(0.75, 'rgba(255, 212, 148, 0.08)')
  gradient.addColorStop(1, 'rgba(255, 210, 140, 0)')
  ctx.fillStyle = gradient
  ctx.beginPath()
  ctx.arc(0, 0, width / 2, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}
