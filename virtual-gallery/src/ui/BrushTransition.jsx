import { useEffect, useMemo, useRef } from 'react'
import { smoothstep, wrapProgress } from '../utils/route'
import { mulberry32 } from '../utils/random'

/**
 * Palette lifted from the opening room: warm cream, ultramarine cobalt and
 * honey, with a few darker accents for depth.
 */
const PALETTE = ['#f4e7cd', '#2c4b9c', '#d9a441', '#f8f1e2', '#1f3c88', '#c98a2e']

const STROKE_COUNT = 104
/** Fraction of the width left completely clear on each side of the doorway. */
const CLEAR_EDGE = 0.44

const WINDOW_START = { open0: 0.064, open1: 0.076, close0: 0.082, close1: 0.1 }
const WINDOW_RETURN = { open0: 0.862, open1: 0.87, close0: 0.876, close1: 0.89 }

const bridgeAlpha = (f, w) =>
  smoothstep(w.open0, w.open1, f) * (1 - smoothstep(w.close0, w.close1, f))

/** Overlay strength at a given route fraction, in either direction. */
function overlayAlpha(fraction) {
  return Math.max(
    bridgeAlpha(fraction, WINDOW_START),
    bridgeAlpha(fraction, WINDOW_RETURN),
  )
}

/**
 * Fixed stroke set, seeded so every lap paints the same way.
 *
 * Strokes are generated in normalised coordinates and biased into the left and
 * right screen bands and their corners. Each one starts near the edge and
 * sweeps inward only as far as CLEAR_EDGE, so the doorway in the middle of the
 * frame is never covered.
 */
function buildStrokes() {
  const random = mulberry32(0x5eed1a7b)
  const strokes = []

  for (let i = 0; i < STROKE_COUNT; i += 1) {
    const side = random() < 0.54 ? -1 : 1
    const corner = random() < 0.5
    const spread = Math.pow(random(), 1.7) * 0.5

    const y = corner ? spread : 1 - spread
    const inward = 0.16 + random() * 0.26
    const x0 = 0.04 + random() * 0.2

    const leftX = Math.min(x0 + inward, CLEAR_EDGE - 0.015)
    const x1 = side === -1 ? leftX : 1 - leftX
    const startX = side === -1 ? x0 : 1 - x0

    strokes.push({
      side,
      x0: startX,
      y0: y,
      x1,
      y1: Math.min(0.985, Math.max(0.015, y + (random() - 0.5) * 0.3)),
      bend: (random() - 0.5) * 0.6,
      width: 7 + random() * 26,
      color: PALETTE[Math.floor(random() * PALETTE.length)],
      speed: 0.45 + random() * 1.3,
      phase: random(),
      alpha: 0.3 + random() * 0.55,
      wag: random() * Math.PI * 2,
    })
  }

  return strokes
}

/**
 * Paints the brushstroke wipe across the doorways.
 *
 * The overlay draws nothing for most of the lap: it fades in as the camera
 * crosses the first threshold, paints a rotating set of tapered strokes that
 * sweep past the left and right edges, and fades out once the visitor is
 * inside. The same effect runs in reverse at the second doorway. Under reduced
 * motion a short cream dissolve replaces the strokes.
 */
export default function BrushTransition({ scrollStateRef, mode, reducedMotion }) {
  const canvasRef = useRef(null)
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 })

  const strokes = useMemo(buildStrokes, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = window.innerWidth
      const height = window.innerHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      sizeRef.current = { width, height, dpr }
    }

    resize()
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])

  useEffect(() => {
    if (mode !== 'scroll') return undefined

    const canvas = canvasRef.current
    if (!canvas) return undefined

    const context = canvas.getContext('2d')
    if (!context) return undefined

    let frame = 0

    const draw = (time) => {
      frame = requestAnimationFrame(draw)

      const { width, height, dpr } = sizeRef.current
      if (!width || !height) return

      const fraction = wrapProgress(scrollStateRef.current.current)
      const strength = overlayAlpha(fraction)

      context.setTransform(1, 0, 0, 1, 0, 0)
      context.clearRect(0, 0, canvas.width, canvas.height)

      if (strength < 0.004) return

      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.lineCap = 'round'
      context.lineJoin = 'round'

      if (reducedMotion) {
        context.globalAlpha = 0.85 * strength
        context.fillStyle = '#efe3cf'
        context.fillRect(0, 0, width, height)
        context.globalAlpha = 1
        return
      }

      const seconds = time * 0.001

      for (let i = 0; i < strokes.length; i += 1) {
        const stroke = strokes[i]
        const travel = (seconds * stroke.speed * 0.35 + stroke.phase) % 1

        // Strokes drift outward, past the edge of the frame, as the wipe
        // progresses. The wag keeps the set feeling hand-painted rather than
        // mechanical.
        const shift = stroke.side * (0.04 + travel * 0.16)
        const wagX = Math.sin(seconds * 1.7 + stroke.wag) * 0.008
        const wagY = Math.cos(seconds * 1.3 + stroke.wag) * 0.006

        const x0 = (stroke.x0 + shift + wagX) * width
        const x1 = (stroke.x1 + shift + wagX) * width
        const y0 = (stroke.y0 + wagY) * height
        const y1 = (stroke.y1 + wagY) * height

        const midX = (x0 + x1) / 2 - stroke.side * stroke.bend * width * 0.09
        const midY = (y0 + y1) / 2 + stroke.bend * height * 0.05

        // Three layered passes carry the paint from a broad, soft body to a
        // narrow, bright core, which reads as a tapered brush mark.
        const passes = [
          { scale: 1, alpha: 0.32 },
          { scale: 0.62, alpha: 0.55 },
          { scale: 0.28, alpha: 0.9 },
        ]

        for (let p = 0; p < passes.length; p += 1) {
          const pass = passes[p]
          context.globalAlpha = stroke.alpha * pass.alpha * strength
          context.strokeStyle = stroke.color
          context.lineWidth = stroke.width * pass.scale
          context.beginPath()
          context.moveTo(x0, y0)
          context.quadraticCurveTo(midX, midY, x1, y1)
          context.stroke()
        }
      }

      context.globalAlpha = 1
    }

    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      context.setTransform(1, 0, 0, 1, 0, 0)
      context.clearRect(0, 0, canvas.width, canvas.height)
    }
  }, [mode, reducedMotion, scrollStateRef, strokes])

  return (
    <div className="brush-transition" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  )
}
