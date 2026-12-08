import * as THREE from 'three'

/**
 * Museum labels are drawn on a canvas so the 3D texture carries live
 * catalogue data rather than a bitmap that would need re-exporting whenever
 * a caption changes.
 */
const LABEL_BG = '#191713'
const LABEL_INK = '#f2e9d8'
const LABEL_MUTED = 'rgba(233, 219, 195, 0.62)'
const LABEL_BRASS = 'rgba(198, 168, 116, 0.55)'

function wrapLines(ctx, text, maxWidth, maxLines) {
  const words = String(text).split(/\s+/)
  const lines = []
  let current = ''

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate
    } else {
      lines.push(current)
      current = word
      if (lines.length === maxLines - 1) break
    }
  }
  if (current && lines.length < maxLines) lines.push(current)
  return lines
}

/**
 * The small engraved label beneath a side-wall painting, or the larger
 * free-standing label beside Salvator Mundi at the end of the hall.
 */
export function createPlaqueTexture({
  artist,
  title,
  year,
  medium,
  dimensions,
  wide = false,
}) {
  const width = 1024
  const height = wide ? 720 : 384
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const ctx = canvas.getContext('2d')
  ctx.fillStyle = LABEL_BG
  ctx.fillRect(0, 0, width, height)

  ctx.strokeStyle = LABEL_BRASS
  ctx.lineWidth = 3
  ctx.strokeRect(16, 16, width - 32, height - 32)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const pad = 74
  const innerWidth = width - pad * 2
  let y = wide ? 128 : 92

  // Artist, letterspaced small caps.
  ctx.fillStyle = 'rgba(211, 178, 122, 0.92)'
  ctx.font = `600 ${wide ? 34 : 30}px "Helvetica Neue", Arial, sans-serif`
  if ('letterSpacing' in ctx) ctx.letterSpacing = wide ? '5px' : '4px'
  const artistLines = wrapLines(ctx, artist.toUpperCase(), innerWidth, 2)
  for (const line of artistLines) {
    ctx.fillText(line, width / 2, y)
    y += wide ? 46 : 40
  }
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'

  // Title, serif and italic to read as a museum caption.
  y += wide ? 8 : 2
  ctx.fillStyle = LABEL_INK
  ctx.font = `italic ${wide ? 52 : 46}px Georgia, "Times New Roman", serif`
  const titleLines = wrapLines(ctx, title, innerWidth, 2)
  for (const line of titleLines) {
    ctx.fillText(line, width / 2, y)
    y += wide ? 62 : 54
  }

  // Year, medium and dimensions.
  y += wide ? 8 : 0
  ctx.fillStyle = LABEL_MUTED
  ctx.font = `400 ${wide ? 30 : 26}px "Helvetica Neue", Arial, sans-serif`
  const detailLines = wide
    ? [year, medium, dimensions].filter(Boolean)
    : [year, dimensions].filter(Boolean)
  const detailText = detailLines.join('   ·   ')
  for (const line of wrapLines(ctx, detailText, innerWidth, 2)) {
    ctx.fillText(line, width / 2, y)
    y += wide ? 40 : 34
  }

  // A thin rule under the caption block.
  ctx.strokeStyle = 'rgba(198, 168, 116, 0.32)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(width / 2 - innerWidth * 0.18, height - (wide ? 72 : 50))
  ctx.lineTo(width / 2 + innerWidth * 0.18, height - (wide ? 72 : 50))
  ctx.stroke()

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  texture.needsUpdate = true
  return texture
}

/**
 * Soft, blurred shadow to sit between a frame and the wall. The feather is
 * baked into the canvas so the plane can be a single transparent quad with
 * no real-time shadow maps.
 */
export function createContactShadowTexture() {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size

  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, size, size)

  const margin = 54
  const radius = 22
  ctx.save()
  ctx.filter = 'blur(16px)'
  ctx.fillStyle = 'rgba(0, 0, 0, 0.62)'
  ctx.beginPath()
  ctx.roundRect(margin, margin, size - margin * 2, size - margin * 2, radius)
  ctx.fill()
  ctx.restore()

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}
